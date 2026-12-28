import {
	type AriaAttributes,
	cloneElement,
	type ReactElement,
	type ReactNode,
	type RefObject,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { cx } from '../../internal/cx.ts';
import { Popup } from '../../internal/popup/Popup.tsx';
import { takeEscape } from '../../internal/use-panel-dismiss.hook.ts';
import { CopyButton } from '../copy-button/CopyButton.tsx';
import { handOver, setOrigin, type Sight, sightOf } from './tooltip.motion.ts';
import styles from './Tooltip.module.css';

/** A hint that follows another one this soon shows at once: the person is reading hints. */
const WARM_FOR = 400;

/** How long the pointer rests on a control before its hint shows. */
const HOVER_DELAY = 300;

/** How long a bubble that is not right at its control, or worth reaching, waits for the pointer. */
const REACH_DELAY = 300;

/**
 * The last hint in sight, whichever tooltip of the page it was: its bubble, when it went away
 * and, while it waits for a pointer that left it, how to close it.
 */
const seen: {
	at: number;
	bubble: HTMLElement | null;
	release?: () => void;
} = {
	at: Number.NEGATIVE_INFINITY,
	bubble: null,
};

/** What opened the hint: the focus and a warm pointer at once, a cold pointer once it has rested. */
type OpenedBy = 'focus' | 'hover' | 'warm';

/**
 * A short hint on hover or keyboard focus of a control: it describes it (the
 * control is `aria-describedby` the hint, whether the bubble shows or not). The
 * bubble shows at once on focus and after a moment on hover (at once when another
 * hint was just in sight, and then it glides from where that one was: moving along
 * a row of them reads fluidly), can be hovered itself, and goes away with Escape (taken for itself: a dialog around it
 * stays open), with a press on the control or when
 * the focus is elsewhere. It is drawn in the top layer, so no container clips it,
 * and takes the opposite side when it does not fit. Never the only place of
 * something the person needs: touch screens have no hover.
 *
 * It hangs from its control. When the control stands for something bigger (the title that
 * leads for a whole card), `anchor` is what it hangs from instead, so it does not cover it.
 *
 * `copy` is a text its bubble offers to copy, with a button, and its own text can be
 * selected: pressed, or with the focus on its button, it stays until the focus leaves. A
 * bubble with `anchor` or `copy` waits a moment for a pointer that left, so it can be reached.
 *
 * Its child is one focusable element (a button, a link, an input). A hint that only
 * repeats the name of its control (the label of an icon-only link) takes
 * `describes={false}`: it shows, and adds nothing to what is read.
 *
 * @example
 * ```tsx
 * <Tooltip content='Downloads as a PDF'>
 *   <Button icon='download' iconOnly variant='ghost'>Download certificate</Button>
 * </Tooltip>
 * ```
 *
 * @returns the control with its tooltip
 */
export const Tooltip = ({
	anchor: beside,
	arrow = true,
	children,
	className,
	content,
	copy,
	describes = true,
	disabled = false,
	side = 'top',
}: TooltipProps) => {
	const id = useId();
	const anchor = useRef<HTMLSpanElement>(null);
	const bubble = useRef<HTMLDivElement>(null);
	// where the last hint was when this one was asked for: what it glides from
	const last = useRef<Sight>(undefined);
	// a press focuses the control too: that focus does not ask for the hint
	const isPressed = useRef(false);
	// the wait of a cold pointer: until it is over there is no bubble, nothing drawn nor placed
	const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);
	// how another hint closes this one, while it waits for the pointer
	const release = useRef<() => void>(undefined);
	const [openedBy, setOpenedBy] = useState<OpenedBy>();
	const isDescription = describes && !disabled;
	const isShown = !disabled && openedBy !== undefined;
	const describedBy = cx(
		children.props['aria-describedby'],
		isDescription && id,
	);

	const forget = () => {
		clearTimeout(waiting.current);
		waiting.current = undefined;

		if (release.current && seen.release === release.current)
			seen.release = undefined;
	};

	const open = (by: OpenedBy) => {
		forget();
		// one hint at a time: the one that waited for the pointer has nothing to wait for
		seen.release?.();
		last.current = sightOf(seen.bubble);
		setOpenedBy(by);
	};

	const close = () => {
		forget();

		// only a hint that reached the screen warms the next one up
		if (openedBy !== undefined) seen.at = performance.now();

		setOpenedBy(undefined);
	};

	// the pointer may only be passing by: its hint opens once it has rested on the control
	const wait = () => {
		forget();
		waiting.current = setTimeout(() => open('hover'), HOVER_DELAY);
	};

	// the pointer left: it may be on its way to the bubble
	const leave = () => {
		if (openedBy === undefined || (!beside && copy === undefined)) {
			close();
			return;
		}

		forget();
		release.current = close;
		seen.release = close;
		waiting.current = setTimeout(close, REACH_DELAY);
	};

	// the popup is placed by now (its effect runs first): the bubble learns where it comes from
	useLayoutEffect(() => {
		const node = bubble.current;

		const hung = (beside ?? anchor).current;

		if (!isShown || !node || !hung) return;

		setOrigin(node, hung);
		handOver(last.current, node);
		last.current = undefined;
		seen.bubble = node;
	}, [beside, isShown]);

	// a control that leaves the page takes the hint it was waiting for with it
	useEffect(
		() => () => {
			clearTimeout(waiting.current);
			if (release.current && seen.release === release.current)
				seen.release = undefined;
		},
		[],
	);

	// a control that loses the focus without saying so (it was replaced, or removed) leaves
	// its hint behind: while it is open by focus, the focus of the page is what keeps it
	useEffect(() => {
		if (openedBy !== 'focus') return;

		const follow = (event: Event) => {
			if (!anchor.current?.contains(event.target as Node))
				setOpenedBy(undefined);
		};

		document.addEventListener('focusin', follow);
		document.addEventListener('pointerdown', follow);

		return () => {
			document.removeEventListener('focusin', follow);
			document.removeEventListener('pointerdown', follow);
		};
	}, [openedBy]);

	return (
		// the wrapper only catches what bubbles from its control: it is not a control itself
		<span
			className={cx(styles.root, className)}
			onBlur={(event) => {
				// from its control to its bubble, or back
				if (event.currentTarget.contains(event.relatedTarget)) return;

				isPressed.current = false;
				close();
			}}
			onFocus={() => {
				if (isPressed.current) isPressed.current = false;
				else open('focus');
			}}
			onKeyDown={(event) => {
				isPressed.current = false;

				if (event.key !== 'Escape') return;

				// a hint in sight takes the key for itself: the dialog it may be in stays open
				if (isShown) takeEscape(event);

				close();

				// the bubble goes with the focus it had: the control takes it, and does not ask again
				if (bubble.current?.contains(document.activeElement)) {
					isPressed.current = true;
					(anchor.current?.firstElementChild as HTMLElement).focus();
				}
			}}
			onMouseEnter={() => {
				if (openedBy !== undefined) {
					forget();
					return;
				}

				if (performance.now() - seen.at < WARM_FOR) open('warm');
				else wait();
			}}
			onMouseLeave={() => {
				if (openedBy !== 'focus') leave();
			}}
			onPointerDown={(event) => {
				// its text is being selected, or copied
				if (bubble.current?.contains(event.target as Node)) return;

				// the control is being used: its hint steps aside
				isPressed.current = true;
				close();
			}}
			ref={anchor}
			role='presentation'
		>
			{cloneElement(children, { 'aria-describedby': describedBy })}

			{/* what assistive technology reads with the control, always there */}
			{isDescription && (
				<span hidden id={id}>
					{content}
				</span>
			)}

			{/* the bubble is the same text for the eyes: hidden from assistive technology */}
			<Popup
				align='center'
				anchor={beside ?? anchor}
				aria-hidden={copy === undefined || undefined}
				className={styles.content}
				data-arrow={arrow || undefined}
				data-opened-by={openedBy}
				gap={0}
				minHeight={0}
				open={isShown}
				ref={bubble}
				side={side}
				tabIndex={copy === undefined ? undefined : -1}
			>
				{copy === undefined ? (
					<span className={styles.bubble}>{content}</span>
				) : (
					<span className={cx(styles.bubble, styles.copyable)}>
						<span aria-hidden className={styles.text}>
							{content}
						</span>
						<CopyButton
							// a press does not take the focus, which would keep the bubble open
							onMouseDown={(event) => event.preventDefault()}
							value={copy}
						/>
					</span>
				)}
			</Popup>
		</span>
	);
};

export interface TooltipProps {
	/** The control the hint describes: one focusable element. */
	children: ReactElement<Pick<AriaAttributes, 'aria-describedby'>>;
	/** The hint: a few words. */
	content: ReactNode;
	/** What the bubble hangs from, when it is not its control: the box its control stands for. */
	anchor?: RefObject<HTMLElement | null>;
	/** The bubble points at its control with an arrow; on by default. */
	arrow?: boolean;
	className?: string;
	/** A text its bubble offers to copy, with a button. */
	copy?: string;
	/** `false` when the hint only repeats the name of its control: it is not read again. */
	describes?: boolean;
	/** No hint for now: neither the bubble nor the description. */
	disabled?: boolean;
	/** The side the bubble prefers; it takes the opposite one when it does not fit. */
	side?: 'bottom' | 'left' | 'right' | 'top';
}
