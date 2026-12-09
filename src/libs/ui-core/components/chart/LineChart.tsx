import { type ComponentProps, type CSSProperties } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { chartColor } from '../legend/Legend.tsx';
import { useChart } from './chart.hook.ts';
import { ChartFrame } from './ChartFrame.tsx';
import {
	LINE_DASHES,
	lineLayout,
	type LineReference,
	type LineSeries,
	markerPath,
} from './line-chart.model.ts';
import styles from './Chart.module.css';
import line from './LineChart.module.css';

export { type LineReference, type LineSeries } from './line-chart.model.ts';

/** The width it draws at before its box is measured. */
const DEFAULT_WIDTH = 640;

/** Half the size of a marker; of the one the tooltip is on; of the area that takes the pointer. */
const MARKER = 3.5;
const MARKER_ACTIVE = 5;
const MARKER_HIT = 10;

/** The drawing of a key entry, in px: the sample across its middle. */
const SAMPLE = { height: 12, viewBox: '0 0 28 12', width: 28 };

/**
 * How figures change along an ordered axis — a KPI month by month, a vital sign
 * reading by reading — as lines, drawn by the kit in SVG (no chart library): a
 * series is a value per category, `null` where there is none (the line breaks
 * there). `area` fills under each line. `reference` draws what the eye compares
 * with, a range (`from` … `to`: a normal range) or a line (`from`: a goal), named
 * with its limits in the key. The value axis starts at zero with round steps;
 * `fit` fits it to the data instead, for values far from zero (a blood pressure,
 * a temperature).
 *
 * Like BarChart, it takes the width of its box and `height` px, and is an image
 * named by its `label` with its data in a table assistive technology reads; the
 * pointer, or the keyboard (one Tab, then the arrows), shows each point's value
 * in a tooltip. Series differ by marker and dash as well as by colour
 * (`--ui-chart-1` … `-6`, the brand's first), all three in the key.
 *
 * @example
 * ```tsx
 * <LineChart
 *   label='Blood pressure'
 *   categories={['08:00', '12:00', '16:00', '20:00']}
 *   series={[
 *     { label: 'Systolic', values: [128, 142, null, 131] },
 *     { label: 'Diastolic', values: [82, 91, null, 84] },
 *   ]}
 *   reference={{ from: 90, to: 120, label: 'Normal systolic' }}
 *   formatValue={(value) => `${value} mmHg`}
 *   fit
 * />
 * ```
 *
 * @returns line chart
 */
export const LineChart = ({
	area = false,
	categories,
	fit = false,
	formatValue,
	height = 280,
	label,
	labels,
	legend,
	reference,
	series,
	...props
}: LineChartProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().lineChart, ...defined(labels) };
	const written =
		formatValue ?? ((value: number) => formatNumber(value, locale));
	const references: readonly LineReference[] = [reference ?? []].flat();
	const isNamed = series.length > 1;
	const { box, ...chart } = useChart({
		width: DEFAULT_WIDTH,
		// a point per value there is: a missing one is no stop
		count: categories.reduce(
			(count, _, category) =>
				count +
				series.filter((serie) =>
					Number.isFinite(serie.values[category]),
				).length,
			0,
		),
	});
	const { bands, hasMarkers, lines, marks, plot, ticks, ...placed } =
		lineLayout({
			categories,
			formatValue: written,
			height,
			references,
			series,
			width: chart.width,
			zero: !fit,
		});
	const colorOf = (index: number) => series[index].color ?? chartColor(index);
	const tips = marks.map((mark) => {
		const name = isNamed
			? [categories[mark.category], series[mark.series].label].join(' · ')
			: categories[mark.category];

		return `${name}: ${written(mark.value)}`;
	});
	const active = chart.active === undefined ? undefined : marks[chart.active];
	const hasKey = legend ?? (isNamed || references.length > 0);
	// a reference as its key and the table of data say it: its name and its limits
	const referenceTexts = references.map(
		({ from, label: name, to = from }) => {
			const limits =
				to === from
					? written(from)
					: texts.range(
							written(Math.min(from, to)),
							written(Math.max(from, to)),
						);

			return `${name ?? texts.reference}: ${limits}`;
		},
	);
	const middle = SAMPLE.height / 2;

	return (
		<ChartFrame
			box={box}
			chart={chart}
			data-area={area ? '' : undefined}
			data-fit={fit ? '' : undefined}
			footer={
				hasKey && (
					<ul aria-label={texts.legend} className={line.key}>
						{series.map((serie, index) => (
							<li className={line.entry} key={index}>
								<svg
									aria-hidden
									className={line.sample}
									{...SAMPLE}
								>
									<line
										className={line.line}
										strokeDasharray={
											LINE_DASHES[
												index % LINE_DASHES.length
											]
										}
										style={{ stroke: colorOf(index) }}
										x1={1}
										x2={SAMPLE.width - 1}
										y1={middle}
										y2={middle}
									/>
									<path
										className={line.point}
										d={markerPath(index, MARKER)}
										style={{ fill: colorOf(index) }}
										transform={`translate(${SAMPLE.width / 2} ${middle})`}
									/>
								</svg>
								{serie.label}
							</li>
						))}
						{references.map(({ from, to = from }, index) => (
							<li
								className={line.entry}
								key={`reference-${index}`}
							>
								<svg
									aria-hidden
									className={line.sample}
									{...SAMPLE}
								>
									{to === from ? (
										<line
											className={line.limit}
											x1={1}
											x2={SAMPLE.width - 1}
											y1={middle}
											y2={middle}
										/>
									) : (
										<rect
											className={line.band}
											height={SAMPLE.height - 2}
											width={SAMPLE.width - 2}
											x={1}
											y={1}
										/>
									)}
								</svg>
								{referenceTexts[index]}
							</li>
						))}
					</ul>
				)
			}
			height={height}
			label={label}
			legendLabel={texts.legend}
			side='top'
			table={{
				headers: [
					texts.category,
					...series.map((serie) => serie.label),
				],
				rows: categories.map((category, index) => [
					category,
					...series.map((serie) => {
						const value = serie.values[index];

						return Number.isFinite(value)
							? written(value ?? 0)
							: texts.missing;
					}),
				]),
			}}
			tips={tips}
			width={chart.width}
			{...props}
		>
			<g aria-hidden>
				{ticks.map((tick) => (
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
				))}
				{bands.map(
					(band, index) =>
						band.label !== undefined && (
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
				{placed.references.map((placedReference, index) =>
					placedReference.top === placedReference.bottom ? (
						<line
							aria-label={referenceTexts[index]}
							className={line.limit}
							key={index}
							x1={plot.left}
							x2={plot.right}
							y1={placedReference.top}
							y2={placedReference.top}
						/>
					) : (
						<rect
							aria-label={referenceTexts[index]}
							className={line.band}
							height={
								placedReference.bottom - placedReference.top
							}
							key={index}
							width={Math.max(plot.right - plot.left, 0)}
							x={plot.left}
							y={placedReference.top}
						/>
					),
				)}
				{active && (
					<line
						className={line.guide}
						x1={active.x}
						x2={active.x}
						y1={plot.top}
						y2={plot.bottom}
					/>
				)}
			</g>

			{lines.map((serie, index) => (
				<g
					aria-hidden
					className={line.series}
					data-active={active?.series === index ? '' : undefined}
					data-dimmed={
						active && active.series !== index ? '' : undefined
					}
					key={index}
				>
					{area &&
						serie.areas.map((d, run) => (
							<path
								aria-label={series[index].label}
								className={line.area}
								d={d}
								data-area=''
								key={run}
								style={{ fill: colorOf(index) }}
							/>
						))}
					{serie.paths.map((d, run) => (
						<path
							aria-label={series[index].label}
							className={line.line}
							d={d}
							key={run}
							strokeDasharray={
								LINE_DASHES[index % LINE_DASHES.length]
							}
							style={{ stroke: colorOf(index) }}
						/>
					))}
				</g>
			))}

			{marks.map((mark, index) => {
				const isActive = chart.active === index;

				return (
					<g
						key={index}
						onPointerEnter={() => chart.point(index)}
						transform={`translate(${mark.x} ${mark.y})`}
					>
						<circle className={line.hit} r={MARKER_HIT} />
						<path
							aria-label={tips[index]}
							className={line.point}
							d={markerPath(
								mark.series,
								isActive ? MARKER_ACTIVE : MARKER,
							)}
							data-active={isActive ? '' : undefined}
							data-mark={index}
							data-quiet={hasMarkers ? undefined : ''}
							style={
								{ fill: colorOf(mark.series) } as CSSProperties
							}
						/>
					</g>
				);
			})}
		</ChartFrame>
	);
};

export interface LineChartProps extends Omit<
	ComponentProps<'div'>,
	'children'
> {
	/** The names of the categories, in order along the axis: a point per series each. */
	categories: readonly string[];
	/** Names the chart for assistive technology, and its table of data. */
	label: string;
	/** The series: a value per category each, `null` where there is none. */
	series: readonly LineSeries[];
	/** Fills under each line, down to zero. */
	area?: boolean;
	/** Fits the value axis to the data instead of starting it at zero. */
	fit?: boolean;
	/** The height of the drawing, in px. Default 280. */
	height?: number;
	/** The texts it shows. */
	labels?: Partial<UiTexts['lineChart']>;
	/** Shows the key; by default with several series or a reference. */
	legend?: boolean;
	/** What the lines are compared with: a range, a line, or several. */
	reference?: LineReference | readonly LineReference[];
	/** How a value is written: on the axis, in the tooltips, the table and the key. */
	formatValue?: (value: number) => string;
}
