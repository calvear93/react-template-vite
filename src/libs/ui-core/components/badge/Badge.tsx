import { type ComponentProps } from 'react';
import { cx } from '../../internal/cx.ts';
import { type Tone } from '../../internal/tone.ts';
import styles from './Badge.module.css';

/**
 * A short state or category. It always carries its word: the tone only supports it.
 * `neutral` is for what is not a state (a role, a category); `primary` is the solid
 * one, for a count, and `brand` the tint of the brand; `dot` adds the dot of its tone.
 *
 * @example
 * ```tsx
 * <Badge tone='success' dot>Active</Badge>
 * <Badge tone='primary'>12</Badge>
 * ```
 *
 * @returns badge
 */
export const Badge = ({
	children,
	className,
	dot = false,
	size = 'md',
	tone = 'neutral',
	...props
}: BadgeProps) => (
	<span
		className={cx(styles.root, styles[tone], styles[size], className)}
		{...props}
	>
		{dot && <span aria-hidden className={styles.dot} />}
		{children}
	</span>
);

/**
 * A short code that heads an option of a Select or a MultiSelect (ADM, RO), in a
 * small Badge of its tone: a narrow field can show only it (`compact`).
 */
export interface OptionBadge {
	/** The code: a few letters. */
	text: string;
	/** Default: neutral. */
	tone?: BadgeProps['tone'];
}

export interface BadgeProps extends ComponentProps<'span'> {
	/** A dot of the tone before the text. */
	dot?: boolean;
	size?: 'lg' | 'md' | 'sm';
	/** A tone of the kit, or one of the two colors of the brand (`primary` solid, `brand` tinted). */
	tone?: Tone | 'brand' | 'primary';
}
