import { type ComponentProps } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { sparkline } from './line-chart.model.ts';
import styles from './Sparkline.module.css';

/** The width and height of each size, in px. */
const SIZES = { lg: [128, 32], md: [96, 24], sm: [64, 16] } as const;

/** The room kept inside the edges, for the stroke and the last point. */
const INSET = 3;

/**
 * A trend at a glance, small enough for a table cell or next to a KPI: a line
 * with no axes, scaled to its own range, broken where a value is `null`. It is
 * an image, read and not explored: its name is its `label` and then its first
 * and last values, its minimum and its maximum (`labels.summary` writes that
 * otherwise). It takes the colour of the text around it, or a `tone`; `dot`
 * marks the last value. To read each value, or to compare series, use LineChart.
 *
 * @example
 * ```tsx
 * <Sparkline label='Sick leaves, last 6 months' values={[120, 135, null, 98, 141, 150]} dot />
 * ```
 *
 * @returns sparkline
 */
export const Sparkline = ({
	className,
	dot = false,
	formatValue,
	label,
	labels,
	size = 'md',
	tone,
	values,
	...props
}: SparklineProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().sparkline, ...defined(labels) };
	const written =
		formatValue ?? ((value: number) => formatNumber(value, locale));
	const [width, height] = SIZES[size];
	const { dots, last, paths, stats } = sparkline({
		height,
		inset: INSET,
		values,
		width,
	});
	const summary = stats
		? texts.summary({
				first: written(stats.first),
				last: written(stats.last),
				max: written(stats.max),
				min: written(stats.min),
			})
		: texts.empty;

	return (
		<svg
			aria-label={`${label}: ${summary}`}
			className={cx(styles.root, className)}
			data-size={size}
			data-tone={tone}
			height={height}
			role='img'
			viewBox={`0 0 ${width} ${height}`}
			width={width}
			{...props}
		>
			{paths.map((d, index) => (
				<path className={styles.line} d={d} key={index} />
			))}
			{dots.map((point, index) => (
				<circle
					className={styles.dot}
					cx={point.x}
					cy={point.y}
					key={index}
					r={1.5}
				/>
			))}
			{dot && last && stats && (
				<circle
					aria-label={written(stats.last)}
					className={styles.dot}
					cx={last.x}
					cy={last.y}
					r={2.5}
				/>
			)}
		</svg>
	);
};

export interface SparklineProps extends Omit<
	ComponentProps<'svg'>,
	'children' | 'values'
> {
	/** Names the trend for assistive technology; its figures are said after it. */
	label: string;
	/** The values, in order; `null` where there is none. */
	values: readonly (number | null)[];
	/** Marks the last value with a dot. */
	dot?: boolean;
	/** The texts it says. */
	labels?: Partial<UiTexts['sparkline']>;
	/** 64 × 16, 96 × 24 (default) or 128 × 32 px. */
	size?: 'lg' | 'md' | 'sm';
	/** Paints it as good, worrying or bad, or in the brand; without it, the colour of the text. */
	tone?: 'brand' | 'danger' | 'success' | 'warning';
	/** How a value is written in what it says. */
	formatValue?: (value: number) => string;
}
