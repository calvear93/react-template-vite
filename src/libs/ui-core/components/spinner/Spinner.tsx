import { type ComponentProps } from 'react';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { LoaderMark } from '../../internal/loader-mark/LoaderMark.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { type SpinnerSize, type SpinnerVariant } from './spinner.variants.ts';
import styles from './Spinner.module.css';

/**
 * Something is loading. It always says so in words: the `label` is announced to
 * assistive technology, and shown next to the spinner with `showLabel`. `block`
 * centers it in the area that is loading.
 *
 * Its drawing is one of `SPINNER_VARIANTS` (`core` by default), in two tones: the
 * one that keeps contrast, and the accent. On a surface of a color, where they would
 * not show, `tone='current'` draws both in the color of the text. An area or a page
 * that loads has `Loading`.
 *
 * @example
 * ```tsx
 * <Spinner />
 * <Spinner block label='Loading orders' showLabel />
 * <Spinner size='md' variant='spokes' />
 * ```
 *
 * @returns spinner
 */
export const Spinner = ({
	block = false,
	className,
	label: given,
	showLabel = false,
	size = 'sm',
	tone = 'brand',
	variant = 'core',
	...props
}: SpinnerProps) => {
	const texts = useTexts().spinner;
	const label = given ?? texts.label;

	return (
		<span
			className={cx(styles.root, block && styles.block, className)}
			data-size={size}
			data-tone={tone}
			data-variant={variant}
			role='status'
			{...props}
		>
			<LoaderMark tone={tone} variant={variant} />
			{showLabel ? (
				<span className={styles.label}>{label}</span>
			) : (
				<VisuallyHidden>{label}</VisuallyHidden>
			)}
		</span>
	);
};

export interface SpinnerProps extends Omit<ComponentProps<'span'>, 'children'> {
	/** Centers the spinner in the area that is loading, with air around it. */
	block?: boolean;
	/** What is loading, in words. */
	label?: string;
	/** Shows the label next to the spinner. */
	showLabel?: boolean;
	/** `sm` (16 px, inside a control), `md` (24 px) or `lg` (40 px). */
	size?: SpinnerSize;
	/**
	 * `brand`: the two tones of the app. `current`: both in the color of the text, for
	 * a surface of a color (a filled button). None of the kit's `Tone`s: a wait is not a
	 * state, and these two are ways to draw it.
	 */
	tone?: 'brand' | 'current';
	/** Its drawing: one of `SPINNER_VARIANTS`. */
	variant?: SpinnerVariant;
}
