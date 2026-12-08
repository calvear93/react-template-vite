import { type ComponentProps, type CSSProperties } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { chartColor } from '../legend/Legend.tsx';
import { useChart } from './chart.hook.ts';
import { barLayout, type BarSeries } from './chart.model.ts';
import { ChartFrame } from './ChartFrame.tsx';
import styles from './Chart.module.css';

export { type BarSeries } from './chart.model.ts';

/** The width it draws at before its box is measured. */
const DEFAULT_WIDTH = 640;

/**
 * Figures by category as bars, drawn by the kit in SVG (no chart library): a
 * series is a value per category; several stand side by side in each category,
 * or one on another with `stacked`. Vertical by default; `horizontal` for long
 * category names or many categories. The value axis starts at zero with round
 * steps; a value under zero is drawn as zero.
 *
 * It takes the width of its box (the drawing is laid out in px, so its text keeps
 * its size) and `height` px. It is an image named by its `label`, with its data
 * in a table assistive technology reads; the pointer, or the keyboard (one Tab,
 * then the arrows), shows each bar's value in a tooltip. A legend names the
 * series when there are several. Colours come from `--ui-chart-1` … `-6`, the
 * accent's first.
 *
 * @example
 * ```tsx
 * <BarChart
 *   label='Reports by month'
 *   categories={['Jan', 'Feb', 'Mar']}
 *   series={[
 *     { label: 'Open', values: [40, 52, 38] },
 *     { label: 'Closed', values: [61, 48, 70] },
 *   ]}
 *   stacked
 * />
 * ```
 *
 * @returns bar chart
 */
export const BarChart = ({
	categories,
	formatValue: format,
	height = 280,
	label,
	labels,
	legend,
	orientation = 'vertical',
	series,
	showValues = false,
	stacked = false,
	...props
}: BarChartProps) => {
	const { locale } = useLocale();
	const formatValue =
		format ?? ((value: number) => formatNumber(value, locale));
	const texts = { ...useTexts().barChart, ...defined(labels) };
	const horizontal = orientation === 'horizontal';
	const isNamed = series.length > 1;
	const { box, ...chart } = useChart({
		count: categories.length * series.length,
		width: DEFAULT_WIDTH,
	});
	const { bands, marks, plot, ticks, totals } = barLayout({
		categories,
		formatValue,
		height,
		horizontal,
		series,
		showValues,
		stacked,
		width: chart.width,
	});
	const colorOf = (index: number) => series[index].color ?? chartColor(index);
	const tips = marks.map((mark) => {
		const name = isNamed
			? [categories[mark.category], series[mark.series].label].join(' · ')
			: categories[mark.category];

		return `${name}: ${formatValue(mark.value)}`;
	});
	const hasTotals = stacked && isNamed;

	return (
		<ChartFrame
			box={box}
			chart={chart}
			data-orientation={orientation}
			data-stacked={stacked ? '' : undefined}
			height={height}
			label={label}
			legend={
				(legend ?? isNamed)
					? series.map((serie, index) => ({
							color: colorOf(index),
							label: serie.label,
						}))
					: undefined
			}
			legendLabel={texts.legend}
			side={horizontal ? 'right' : 'top'}
			table={{
				headers: [
					texts.category,
					...series.map((serie) => serie.label),
					...(hasTotals ? [texts.total] : []),
				],
				rows: categories.map((category, index) => [
					category,
					...series.map((serie) =>
						formatValue(serie.values[index] ?? 0),
					),
					...(hasTotals ? [formatValue(totals[index].value)] : []),
				]),
			}}
			tips={tips}
			width={chart.width}
			{...props}
		>
			<g aria-hidden className={styles.axis}>
				{ticks.map((tick) =>
					horizontal ? (
						<g key={tick.value}>
							<line
								className={styles.grid}
								x1={tick.at}
								x2={tick.at}
								y1={plot.top}
								y2={plot.bottom}
							/>
							<text
								className={styles.tick}
								textAnchor='middle'
								x={tick.at}
								y={plot.bottom + 16}
							>
								{tick.label}
							</text>
						</g>
					) : (
						<g key={tick.value}>
							<line
								className={styles.grid}
								x1={plot.left}
								x2={plot.right}
								y1={tick.at}
								y2={tick.at}
							/>
							<text
								className={styles.tick}
								dominantBaseline='middle'
								textAnchor='end'
								x={plot.left - 8}
								y={tick.at}
							>
								{tick.label}
							</text>
						</g>
					),
				)}
				{bands.map((band, index) =>
					horizontal ? (
						<text
							className={styles.category}
							dominantBaseline='middle'
							key={index}
							textAnchor='end'
							x={plot.left - 8}
							y={band.center}
						>
							{band.label}
						</text>
					) : (
						<text
							className={styles.category}
							key={index}
							textAnchor='middle'
							x={band.center}
							y={plot.bottom + 18}
						>
							{band.label}
						</text>
					),
				)}
			</g>

			{marks.map((mark, index) => (
				<rect
					aria-label={tips[index]}
					className={styles.mark}
					data-active={chart.active === index ? '' : undefined}
					data-mark={index}
					height={mark.height}
					key={index}
					onPointerEnter={() => chart.point(index)}
					rx={stacked ? 0 : 2}
					style={{ fill: colorOf(mark.series) } as CSSProperties}
					width={mark.width}
					x={mark.x}
					y={mark.y}
				/>
			))}

			{showValues &&
				(stacked ? totals : marks).map((mark, index) => (
					<text
						className={styles.value}
						dominantBaseline={horizontal ? 'middle' : 'auto'}
						key={index}
						textAnchor={horizontal ? 'start' : 'middle'}
						x={mark.tip.x + (horizontal ? 4 : 0)}
						y={mark.tip.y - (horizontal ? 0 : 6)}
					>
						{formatValue(mark.value)}
					</text>
				))}
		</ChartFrame>
	);
};

export interface BarChartProps extends Omit<ComponentProps<'div'>, 'children'> {
	/** The names of the categories, in order: one bar (or stack) each. */
	categories: readonly string[];
	/** Names the chart for assistive technology, and its table of data. */
	label: string;
	/** The series: a value per category each. */
	series: readonly BarSeries[];
	/** The height of the drawing, in px. Default 280. */
	height?: number;
	/** The texts it shows. */
	labels?: Partial<UiTexts['barChart']>;
	/** Shows the legend; by default only with several series. */
	legend?: boolean;
	orientation?: 'horizontal' | 'vertical';
	/** Writes each value at the end of its bar (the total of a stack). */
	showValues?: boolean;
	/** One series on another in each category, instead of side by side. */
	stacked?: boolean;
	/** How a value is written: on the axis, in the tooltips, the table and the labels. */
	formatValue?: (value: number) => string;
}
