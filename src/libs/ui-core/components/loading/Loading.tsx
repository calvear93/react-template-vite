import {
	type ComponentProps,
	type ReactNode,
	useEffect,
	useMemo,
	useState,
} from 'react';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { LoaderMark } from '../../internal/loader-mark/LoaderMark.tsx';
import { type SpinnerVariant } from '../spinner/spinner.variants.ts';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import {
	type LoadingMessage,
	loadingMessages,
	loadingText,
	nextLoadingChange,
} from './loading.model.ts';
import styles from './Loading.module.css';

/** How long the text that leaves stays, in ms: more than its transition takes. */
const LEAVE_MS = 600;

/**
 * What a loader says now. The wait is counted from when the loader first shows, so new
 * messages or a new label never start it again.
 *
 * @param label - what is loading, in words
 * @param messages - what it says as the wait grows; `false` keeps the label
 *
 * @returns the text
 */
const useLoadingText = (
	label: string,
	messages: readonly LoadingMessage[] | false,
) => {
	const [start] = useState(() => Date.now());
	const [elapsed, setElapsed] = useState(0);

	useEffect(() => {
		if (!messages) return;

		let timer: ReturnType<typeof setTimeout> | undefined;

		const plan = () => {
			const wait = nextLoadingChange(Date.now() - start, messages);

			if (wait === undefined) return;

			timer = setTimeout(() => {
				setElapsed(Date.now() - start);
				plan();
			}, wait);
		};

		plan();

		return () => clearTimeout(timer);
	}, [messages, start]);

	return messages ? loadingText(label, elapsed, messages) : label;
};

/**
 * An area or a page is loading: a drawing (`variant`, one of `SPINNER_VARIANTS`,
 * `drops` by default) and what is loading in words. When the wait grows longer than usual, the text changes to say it
 * is still loading (`messages`, three by default, in the language of the page), each
 * one taking the place of the one before. `mark` puts the logo of the app in
 * its place, with a light going around it. For a short wait inside a control use a `Spinner`; for content that reloads,
 * a `LoadingOverlay`.
 *
 * @example
 * ```tsx
 * <Loading label='Loading orders' />
 * <Loading variant='orbits' />
 * <Loading mark={<img alt='' src={logo} />} size='lg' />
 * <Loading fill='screen' size='lg' />
 * <Loading messages={[{ after: 3000, text: 'Reading the file' }]} />
 * ```
 *
 * @returns loading
 */
export const Loading = ({
	className,
	fill,
	label: given,
	mark,
	messages: givenMessages,
	showLabel = true,
	size = 'md',
	variant = 'drops',
	...props
}: LoadingProps) => {
	const texts = useTexts().loading;
	const label = given ?? texts.label;
	const ofLanguage = useMemo(
		() => loadingMessages(texts.messages),
		[texts.messages],
	);
	const text = useLoadingText(label, givenMessages ?? ofLanguage);
	const [shown, setShown] = useState(text);
	const [leaving, setLeaving] = useState<string>();

	if (text !== shown) {
		setShown(text);
		setLeaving(shown);
	}

	useEffect(() => {
		if (leaving === undefined) return;

		const timer = setTimeout(() => setLeaving(undefined), LEAVE_MS);

		return () => clearTimeout(timer);
	}, [leaving, shown]);

	return (
		<div
			className={cx(styles.root, className)}
			data-fill={fill}
			// a tour waits for what is still loading
			data-loading
			data-size={size}
			role='status'
			{...props}
		>
			{mark === undefined ? (
				<LoaderMark variant={variant} />
			) : (
				<span aria-hidden='true' className={styles.mark}>
					<LoaderMark className={styles.orbit} variant='squircle' />
					{mark}
				</span>
			)}

			{showLabel ? (
				<span className={styles.message}>
					{leaving !== undefined && (
						<span
							aria-hidden='true'
							className={styles.leaving}
							key={`leaving-${leaving}`}
						>
							{leaving}
						</span>
					)}
					<span
						className={cx(
							styles.text,
							leaving !== undefined && styles.entering,
						)}
						key={shown}
					>
						{shown}
					</span>
				</span>
			) : (
				<VisuallyHidden>{shown}</VisuallyHidden>
			)}
		</div>
	);
};

export interface LoadingProps extends Omit<ComponentProps<'div'>, 'children'> {
	/**
	 * Takes the height of its place and stands in the middle of it: `screen` when nothing
	 * else shows yet, `page` for the content of a page under its header. Without it, it is
	 * as tall as what it draws.
	 */
	fill?: 'page' | 'screen';
	/** What is loading, in words. Default: «Loading», in the language of the page. */
	label?: string;
	/** The logo of the app, as decoration, a light going around it: it takes the place of the `variant`. */
	mark?: ReactNode;
	/**
	 * What it says as the wait grows longer, each from its `after` (ms) on. `false`
	 * keeps the label however long the wait. Default: the three of the language.
	 */
	messages?: readonly LoadingMessage[] | false;
	/** Shows the text under the mark. Off, it is only announced. */
	showLabel?: boolean;
	/** `md` for an area of a page, `lg` for a whole page. */
	size?: 'lg' | 'md';
	/** Its drawing: one of `SPINNER_VARIANTS`. */
	variant?: SpinnerVariant;
}
