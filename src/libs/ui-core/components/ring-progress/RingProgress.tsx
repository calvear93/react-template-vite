import { type ComponentProps, type ReactNode } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { byLocale } from '../../format/locale.ts';
import { clamp } from '../../internal/clamp.ts';
import { cx } from '../../internal/cx.ts';
import { type Tone } from '../../internal/tone.ts';
import styles from './RingProgress.module.css';

/** A share of the whole, as the language of the kit writes a percentage. */
const percentFormat = byLocale(
	(locale) => new Intl.NumberFormat(locale, { style: 'percent' }),
);

/** The side of each size, in px, and the width of its ring when none is given. */
const SIZES = {
	lg: { side: 112, thickness: 10 },
	md: { side: 80, thickness: 8 },
	sm: { side: 48, thickness: 5 },
} as const;

/** The side of the drawing: the ring is drawn on a 36 × 36 grid and scaled to its size. */
const GRID = 36;

/**
 * How far something is, as a ring: a figure of a KPI (the reports closed, the
 * documents received). The ring fills clockwise from the top; its center says the
 * percentage, or what it is given (`6 of 8`). It is a `progressbar` named by its
 * `label`, the percentage said as its value whatever the center shows.
 *
 * `size` sets its side (48, 80 or 112 px) and `thickness` the width of the ring in
 * px; `tone` paints a share that is good, worrying or bad.
 *
 * @example
 * ```tsx
 * <RingProgress label='Closed cases' value={72} />
 * <RingProgress label='Documents received' value={6} max={8} tone='warning'>6 of 8</RingProgress>
 * ```
 *
 * @returns ring progress
 */
export const RingProgress = ({
	children,
	className,
	label,
	max = 100,
	size = 'md',
	style,
	thickness = SIZES[size].thickness,
	tone = 'brand',
	value,
	...props
}: RingProgressProps) => {
	const { locale } = useLocale();
	const clamped = Number.isFinite(value)
		? clamp(value, 0, Math.max(max, 0))
		: 0;
	const share = max > 0 ? clamped / max : 0;
	const percent = percentFormat(locale).format(share);
	// the ring is drawn inside the grid: its width, in the units of the grid, off the radius
	const stroke = (thickness * GRID) / SIZES[size].side;
	const radius = (GRID - stroke) / 2;

	return (
		<div
			aria-label={label}
			aria-valuemax={max}
			aria-valuemin={0}
			aria-valuenow={clamped}
			aria-valuetext={percent}
			className={cx(styles.root, className)}
			data-size={size}
			data-tone={tone}
			role='progressbar'
			style={{ ...style, inlineSize: SIZES[size].side }}
			{...props}
		>
			<svg
				aria-hidden
				className={styles.ring}
				focusable='false'
				viewBox={`0 0 ${GRID} ${GRID}`}
			>
				<circle
					className={styles.track}
					cx={GRID / 2}
					cy={GRID / 2}
					r={radius}
					strokeWidth={stroke}
				/>
				{/* nothing done is no stroke at all: a round cap would draw a dot */}
				{share > 0 && (
					<circle
						className={styles.indicator}
						cx={GRID / 2}
						cy={GRID / 2}
						pathLength={100}
						r={radius}
						strokeDasharray={`${share * 100} 100`}
						strokeWidth={stroke}
						transform={`rotate(-90 ${GRID / 2} ${GRID / 2})`}
					/>
				)}
			</svg>
			<span className={styles.center}>{children ?? percent}</span>
		</div>
	);
};

export interface RingProgressProps extends Omit<
	ComponentProps<'div'>,
	'children'
> {
	/** What is measured: the name of the ring. */
	label: string;
	/** How far, from 0 to `max`. */
	value: number;
	/** What its center shows instead of the percentage (`6 of 8`). */
	children?: ReactNode;
	max?: number;
	/** Its side: 48, 80 or 112 px. */
	size?: keyof typeof SIZES;
	/** The width of the ring, in px. */
	thickness?: number;
	/**
	 * `success`, `warning` and `danger` say how good the share is; `brand` says nothing.
	 * No `info` nor `neutral`: that is `brand`.
	 */
	tone?: Exclude<Tone, 'info' | 'neutral'> | 'brand';
}
