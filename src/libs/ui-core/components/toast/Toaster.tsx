import {
	type CSSProperties,
	type RefObject,
	useCallback,
	useEffect,
	useEffectEvent,
	useLayoutEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { TONE_ICONS } from '../../internal/tone.ts';
import { usePresence } from '../../internal/use-presence.hook.ts';
import {
	dragToast,
	enterToast,
	type Flick,
	glideToasts,
	holdPlace,
	leaveToast,
	measureToasts,
	type ToastMotion,
	toastMotion,
	toastOffset,
	type ToastPlaces,
} from './toast.motion.ts';
import {
	dismissToast,
	getToasts,
	getToastSettings,
	subscribeToasts,
	subscribeToastSettings,
	type ToastItem,
	type ToastSettings,
} from './toast.store.ts';
import styles from './Toaster.module.css';

const POSITIONS = {
	'bottom-left': styles.bottomLeft,
	'bottom-right': styles.bottomRight,
	'top-left': styles.topLeft,
	'top-right': styles.topRight,
} as const;

/** A toast on the screen: one of the store, or one it dropped that is on its way out. */
interface Shown {
	isDismissed: boolean;
	item: ToastItem;
}

/**
 * What the toaster shows after the store changed: what it showed, in its place (marked as
 * dismissed when the store dropped it), and the new toasts after them.
 *
 * @param shown - what the toaster shows now
 * @param items - the toasts of the store
 *
 * @returns what the toaster shows next
 */
const follow = (
	shown: readonly Shown[],
	items: readonly ToastItem[],
): Shown[] => {
	const kept = new Map(items.map((item) => [item.id, item]));
	const known = new Set(shown.map(({ item }) => item.id));

	return [
		// a toast asked again comes as a new object: the fresh one replaces it
		...shown.map(({ item }) => ({
			isDismissed: !kept.has(item.id),
			item: kept.get(item.id) ?? item,
		})),
		...items
			.filter((item) => !known.has(item.id))
			.map((item) => ({ isDismissed: false, item })),
	];
};

const Toast = ({
	closeLabel,
	isAtBottom,
	isDismissed,
	item,
	motion: base,
	onGone,
	places,
}: Shown & {
	closeLabel: string;
	isAtBottom: boolean;
	motion: ToastMotion;
	places: RefObject<ToastPlaces | null>;
	onGone: () => void;
}) => {
	const toast = useRef<HTMLDivElement>(null);
	const flick = useRef<Flick>(undefined);
	const [isPaused, setIsPaused] = useState(false);
	const [isDragged, setIsDragged] = useState(false);
	const isDraggable = item.draggable !== false;

	const getMotion = useEffectEvent(() => toastMotion(item.motion, base));
	const enter = useEffectEvent((node: HTMLElement) =>
		enterToast(node, getMotion()),
	);
	const leave = useEffectEvent((node: HTMLElement) => {
		leaveToast(node, getMotion(), flick.current);
		holdPlace(
			node,
			node.parentElement as HTMLElement,
			isAtBottom,
			places.current?.get(node),
		);
	});
	const dismiss = useEffectEvent((how: Flick) => {
		flick.current = how;
		dismissToast(item.id);
	});

	useLayoutEffect(() => {
		if (toast.current) enter(toast.current);
	}, []);

	// before usePresence, which waits for the animations its way out has by then
	useLayoutEffect(() => {
		if (isDismissed && toast.current) leave(toast.current);
	}, [isDismissed]);

	useEffect(() => {
		if (!isDraggable || !toast.current) return;

		return dragToast(toast.current, {
			onDrag: setIsDragged,
			getMotion: () => getMotion(),
			onDismiss: (how) => dismiss(how),
		});
	}, [isDraggable]);

	const { isLeaving, isPresent } = usePresence(!isDismissed, toast);

	// one countdown at a time, and only while neither the pointer nor the focus is on it, nor is it dragged
	useEffect(() => {
		if (isPaused || isDragged || isDismissed || item.duration <= 0) return;

		const timer = setTimeout(() => dismissToast(item.id), item.duration);

		return () => clearTimeout(timer);
	}, [isDismissed, isDragged, isPaused, item.duration, item.id, item.times]);

	// its way out is over: the toaster forgets it
	useEffect(() => {
		if (!isPresent) onGone();
	}, [isPresent, onGone]);

	if (!isPresent) return null;

	return (
		<div
			className={cx(styles.toast, styles[item.tone])}
			data-draggable={isDraggable || undefined}
			data-leaving={isLeaving || undefined}
			onBlur={() => setIsPaused(false)}
			onFocus={() => setIsPaused(true)}
			onKeyDown={(event) => {
				if (event.key !== 'Escape') return;

				// for itself: what is around it does not close too
				event.preventDefault();
				event.stopPropagation();
				dismissToast(item.id);
			}}
			onMouseEnter={() => setIsPaused(true)}
			onMouseLeave={() => setIsPaused(false)}
			ref={toast}
			role={item.tone === 'danger' ? 'alert' : 'status'}
		>
			<Icon
				className={styles.icon}
				name={TONE_ICONS[item.tone]}
				size='sm'
			/>

			<div className={styles.body}>
				<p className={styles.message}>{item.message}</p>
				{item.description && (
					<p className={styles.description}>{item.description}</p>
				)}
			</div>

			<button
				aria-label={closeLabel}
				className={styles.close}
				onClick={() => dismissToast(item.id)}
				type='button'
			>
				<Icon name='close' size='sm' />
			</button>
		</div>
	);
};

/**
 * The region where the toasts of `toast()` appear. UiProvider mounts one; an app
 * without UiProvider places it once, near its root. A toast that is dismissed stays
 * for the moment its way out takes, and the others glide to its place.
 *
 * A toast slides in from its side with a subtle bounce, and is taken away with its button, with
 * Escape while it has the focus, or dragged to its side. `motion` says how all of them move, and
 * `offset` what they keep from the edges of the screen; under UiProvider, `configureToasts()` does. With less motion asked by the person
 * nothing moves, whatever it says.
 *
 * @example
 * ```tsx
 * <Toaster motion={{ animation: 'pop', bounce: 0.4 }} offset={{ y: 72 }} position='bottom-right' />
 * ```
 *
 * @returns toaster
 */
export const Toaster = ({ labels, ...props }: ToasterProps) => {
	const { motion, offset, position } = {
		position: 'top-right' as const,
		...defined(props),
		...defined(
			useSyncExternalStore(subscribeToastSettings, getToastSettings),
		),
	};
	const texts = { ...useTexts().toaster, ...defined(labels) };
	const { x, y } = toastOffset(offset);
	const region = useRef<HTMLDivElement>(null);
	const places = useRef<ToastPlaces>(null);

	// where the toasts are is read before the page changes: the ones that stay glide from there
	const subscribe = useCallback(
		(listener: () => void) =>
			subscribeToasts(() => {
				if (region.current)
					places.current = measureToasts(region.current);

				listener();
			}),
		[],
	);
	const items = useSyncExternalStore(subscribe, getToasts);
	const [followed, setFollowed] = useState(items);
	const [shown, setShown] = useState(() => follow([], items));

	if (items !== followed) {
		setFollowed(items);
		setShown(follow(shown, items));
	}

	const glide = useEffectEvent(() => {
		if (region.current && places.current)
			glideToasts(region.current, toastMotion(motion), places.current);

		places.current = null;
	});

	useLayoutEffect(() => glide(), [shown]);

	return (
		<div
			aria-label={texts.region}
			className={cx(styles.region, POSITIONS[position])}
			ref={region}
			role='region'
			style={
				{
					'--ui-toaster-x': `${x}px`,
					'--ui-toaster-y': `${y}px`,
				} as CSSProperties
			}
		>
			{shown.map(({ isDismissed, item }) => (
				<Toast
					closeLabel={texts.close}
					isAtBottom={position.startsWith('bottom')}
					isDismissed={isDismissed}
					item={item}
					key={item.id}
					motion={toastMotion(motion)}
					onGone={() =>
						setShown((current) =>
							current.filter(
								(other) => other.item.id !== item.id,
							),
						)
					}
					places={places}
				/>
			))}
		</div>
	);
};

export interface ToasterProps extends ToastSettings {
	/** Its texts: `close` names the close button of each toast, `region` the region. */
	labels?: Partial<UiTexts['toaster']>;
}
