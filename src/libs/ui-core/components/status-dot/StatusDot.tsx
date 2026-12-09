import { type ComponentProps } from 'react';
import { cx } from '../../internal/cx.ts';
import { type Tone } from '../../internal/tone.ts';
import styles from './StatusDot.module.css';

/**
 * A dot of state, for a live state next to its text. Alone, it needs a `label`:
 * the state said in words for assistive technology. `pulse` marks what is
 * happening now. Without a `tone` it is `neutral`: a dot says a state only when
 * it is given one.
 *
 * @example
 * ```tsx
 * <StatusDot tone='success' /> Online
 * <StatusDot tone='danger' label='Offline' />
 * ```
 *
 * @returns dot
 */
export const StatusDot = ({
	className,
	label,
	pulse = false,
	tone = 'neutral',
	...props
}: StatusDotProps) => (
	<span
		className={cx(
			styles.root,
			styles[tone],
			pulse && styles.pulse,
			className,
		)}
		{...(label
			? { 'aria-label': label, role: 'img' }
			: { 'aria-hidden': true })}
		{...props}
	/>
);

export interface StatusDotProps extends Omit<
	ComponentProps<'span'>,
	'children'
> {
	/** The state in words, for a dot that stands alone. */
	label?: string;
	/** Beats, for a state that is live. */
	pulse?: boolean;
	/** Default: `neutral`. */
	tone?: Tone;
}
