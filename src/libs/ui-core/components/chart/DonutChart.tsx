import { type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { byLocale } from '../../format/locale.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { chartColor } from '../legend/Legend.tsx';
import { useChart } from './chart.hook.ts';
import { arcPath, donutSlices } from './chart.model.ts';
import { ChartFrame } from './ChartFrame.tsx';
import styles from './Chart.module.css';

/** A share of the whole, as the language of the kit writes a percentage. */
const percentFormat = byLocale(
	(locale) =>
		new Intl.NumberFormat(locale, {
			maximumFractionDigits: 1,
			style: 'percent',
		}),
);

/** The side of the drawing, in the units of its viewBox. */
const SIDE = 200;

/** One part of a DonutChart. */
export interface DonutItem {
	label: string;
	value: number;
	/** Any CSS colour; without it, the chart palette in its place. */
	color?: string;
}

/**
 * The parts of a whole as a ring, drawn by the kit in SVG (no chart library):
 * each item a slice, clockwise from the top in the order given; its centre says
 * the total, or what it is given. A value of zero (or less) takes no slice but
 * stays in the legend and the table. For a single share use RingProgress; to
 * compare more than five or six parts, a BarChart reads better.
 *
 * It is an image named by its `label`, with its data and shares in a table
 * assistive technology reads; the pointer, or the keyboard (one Tab, then the
 * arrows), shows each slice's value and share in a tooltip. The legend lists
 * every item with its value. Colours come from `--ui-chart-1` … `-6`, the
 * accent's first; `--ui-chart-donut-size` sets its side (12rem).
 *
 * @example
 * ```tsx
 * <DonutChart
 *   label='Reports by status'
 *   items={[
 *     { label: 'Open', value: 120 },
 *     { label: 'In review', value: 45 },
 *     { label: 'Overdue', value: 8, color: 'var(--ui-color-danger-line)' },
 *   ]}
 * />
 * ```
 *
 * @returns donut chart
 */
export const DonutChart = ({
	centerLabel,
	centerValue,
	formatValue: format,
	items,
	label,
	labels,
	legend = true,
	thickness = 28,
	...props
}: DonutChartProps) => {
	const { locale } = useLocale();
	const formatValue =
		format ?? ((value: number) => formatNumber(value, locale));
	const texts = { ...useTexts().donutChart, ...defined(labels) };
	const slices = donutSlices(items.map((item) => item.value));
	const total = items.reduce((sum, item) => sum + Math.max(item.value, 0), 0);
	const { box, ...chart } = useChart({ count: slices.length, width: SIDE });
	const colorOf = (index: number) => items[index].color ?? chartColor(index);
	const shareOf = (value: number) =>
		percentFormat(locale).format(
			total > 0 ? Math.max(value, 0) / total : 0,
		);
	const tips = slices.map(({ index }) => {
		const { label: name, value } = items[index];

		return `${name}: ${formatValue(value)} (${shareOf(value)})`;
	});
	const outer = SIDE / 2 - 2;

	return (
		<ChartFrame
			box={box}
			chart={chart}
			data-kind='donut'
			height={SIDE}
			label={label}
			legend={
				legend
					? items.map((item, index) => ({
							color: colorOf(index),
							label: item.label,
							value: formatValue(item.value),
						}))
					: undefined
			}
			legendLabel={texts.legend}
			overlay={
				<span aria-hidden className={styles.center}>
					{total > 0 && (
						<span className={styles.figure}>
							{centerValue ?? formatValue(total)}
						</span>
					)}
					<span className={styles.caption}>
						{total > 0 ? (centerLabel ?? texts.total) : texts.empty}
					</span>
				</span>
			}
			side='top'
			table={{
				headers: [texts.category, texts.value, texts.share],
				rows: items.map((item) => [
					item.label,
					formatValue(item.value),
					shareOf(item.value),
				]),
			}}
			tips={tips}
			width={SIDE}
			{...props}
		>
			<circle
				className={styles.grid}
				cx={SIDE / 2}
				cy={SIDE / 2}
				fill='none'
				r={outer - thickness / 2}
				strokeWidth={thickness}
			/>
			{slices.map((slice, mark) => (
				<path
					aria-label={tips[mark]}
					className={cx(styles.mark, styles.slice)}
					d={arcPath({
						cx: SIDE / 2,
						cy: SIDE / 2,
						end: slice.end,
						inner: outer - thickness,
						outer,
						start: slice.start,
					})}
					data-active={chart.active === mark ? '' : undefined}
					data-mark={mark}
					key={slice.index}
					onPointerEnter={() => chart.point(mark)}
					style={{ fill: colorOf(slice.index) } as CSSProperties}
				/>
			))}
		</ChartFrame>
	);
};

export interface DonutChartProps extends Omit<
	ComponentProps<'div'>,
	'children'
> {
	/** The parts, in order. */
	items: readonly DonutItem[];
	/** Names the chart for assistive technology, and its table of data. */
	label: string;
	/** Under the figure of the centre. Default: `total` of the texts. */
	centerLabel?: ReactNode;
	/** The figure of the centre. Default: the total, written by `formatValue`. */
	centerValue?: ReactNode;
	/** The texts it shows. */
	labels?: Partial<UiTexts['donutChart']>;
	/** Shows the legend, every item with its value. Default true. */
	legend?: boolean;
	/** The width of the ring, in the units of its 200 × 200 drawing. Default 28. */
	thickness?: number;
	/** How a value is written: in the centre, the tooltips, the legend and the table. */
	formatValue?: (value: number) => string;
}
