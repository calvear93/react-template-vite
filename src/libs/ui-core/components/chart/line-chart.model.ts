import { CHAR_WIDTH, niceTicks, truncate } from './chart.model.ts';

/** A series of a line chart: its name and a value per category, `null` where there is none. */
export interface LineSeries {
	label: string;
	values: readonly (number | null)[];
	/** Any CSS colour; without it, the chart palette in its place. */
	color?: string;
}

/** A value the eye compares the lines with: a range (`from` … `to`), or a line without `to`. */
export interface LineReference {
	from: number;
	/** What it is: «Normal range», «Goal». */
	label?: string;
	to?: number;
}

/** A place in the drawing, in the units of its viewBox (px). */
export interface LinePoint {
	x: number;
	y: number;
}

/** A point of a LineChart, placed. */
export interface LineMark extends LinePoint {
	category: number;
	series: number;
	value: number;
}

/** What a LineChart draws, in the units of its viewBox (px). */
export interface LineLayout {
	/** The place of each category along the axis; its label cut to fit, none where it would overlap. */
	bands: { center: number; label?: string }[];
	/** Where an area ends: zero, or the end of the axis nearest to it. */
	baseline: number;
	/** Whether the points are far enough apart to draw each one's marker. */
	hasMarkers: boolean;
	/** Each series: a path per unbroken run of its line, and of its area. */
	lines: { areas: string[]; paths: string[] }[];
	/** Every point with a value, category by category. */
	marks: LineMark[];
	plot: { bottom: number; left: number; right: number; top: number };
	/** Each reference, from its upper edge to its lower one (the same for a line). */
	references: { bottom: number; top: number }[];
	/** Each tick of the value axis: its value and its place along the axis. */
	ticks: { at: number; label: string; value: number }[];
}

/** The shapes that tell the series apart without their colour, in order. */
export const MARKER_SHAPES = [
	'circle',
	'square',
	'diamond',
	'triangle',
] as const;

/** The dashes that tell the series apart without their colour, in order (none: a solid line). */
export const LINE_DASHES = [undefined, '6 4', '2 4', '10 4 2 4'] as const;

/** The space between two categories under which their markers would touch. */
const MARKER_ROOM = 14;

/** A coordinate as a path writes it: two decimals at most. */
const px = (value: number) => Number(value.toFixed(2));

/**
 * The ticks of an axis that covers a range: round steps (those of `niceTicks`)
 * from the first one at or under `min` to the first at or over `max`. From zero
 * it is the axis of a bar chart.
 *
 * @example
 * ```ts
 * niceScale(62, 148); // [50, 75, 100, 125, 150]
 * ```
 *
 * @param min - the smallest value the axis shows
 * @param max - the largest
 * @param count - about how many steps
 *
 * @returns the ticks, the first one the foot of the axis and the last its top
 */
export const niceScale = (min: number, max: number, count = 4) => {
	if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
	if (min === 0) return niceTicks(max, count);

	// a single value gets room around it
	const room = min === max ? Math.abs(min) * 0.1 : 0;
	const [from, to] = [min - room, max + room];
	const [, step] = niceTicks(to - from, count);
	const first = Math.floor(from / step + 1e-9);
	const last = Math.ceil(to / step - 1e-9);

	return Array.from({ length: last - first + 1 }, (_, index) =>
		Number(((first + index) * step).toPrecision(12)),
	);
};

/**
 * The unbroken runs of a line: the points in order, cut where one is missing.
 *
 * @param points - a point per category, `undefined` where there is no value
 *
 * @returns the runs; one of a single point is a point with no line
 */
export const lineRuns = <T>(points: readonly (T | undefined)[]): T[][] => {
	const runs: T[][] = [];
	let run: T[] | undefined;

	for (const point of points) {
		if (point === undefined) {
			run = undefined;
			continue;
		}

		if (!run) {
			run = [];
			runs.push(run);
		}

		run.push(point);
	}

	return runs;
};

/**
 * The path of a run of a line, in straight segments.
 *
 * @param run - its points, in order
 *
 * @returns the `d` of a path
 */
export const linePath = (run: readonly LinePoint[]) =>
	run
		.map(
			(point, index) =>
				`${index === 0 ? 'M' : 'L'} ${px(point.x)} ${px(point.y)}`,
		)
		.join(' ');

/**
 * The path of the area under a run of a line, closed down (or up) to the baseline.
 *
 * @param run - its points, in order
 * @param baseline - the `y` the area ends at
 *
 * @returns the `d` of a path
 */
export const areaPath = (run: readonly LinePoint[], baseline: number) =>
	`${linePath(run)} L ${px(run.at(-1)?.x ?? 0)} ${px(baseline)} L ${px(run[0]?.x ?? 0)} ${px(baseline)} Z`;

/**
 * The marker of the points of a series, around the origin (place it with a
 * `transform`): a circle for the first series, then a square, a diamond and a
 * triangle, and again.
 *
 * @param series - the place of the series, from 0
 * @param radius - half its size
 *
 * @returns the `d` of a path
 */
export const markerPath = (series: number, radius: number) => {
	const shape = MARKER_SHAPES[series % MARKER_SHAPES.length];
	const r = px(radius);

	if (shape === 'circle')
		return `M ${-r} 0 a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;

	if (shape === 'square') {
		const side = px(radius * 0.9);

		return `M ${-side} ${-side} H ${side} V ${side} H ${-side} Z`;
	}

	const reach = px(radius * 1.25);

	return shape === 'diamond'
		? `M 0 ${-reach} L ${reach} 0 L 0 ${reach} L ${-reach} 0 Z`
		: `M 0 ${-reach} L ${reach} ${px(reach * 0.8)} L ${-reach} ${px(reach * 0.8)} Z`;
};

/** A value a line can draw. */
const isValue = (value: number | null | undefined): value is number =>
	Number.isFinite(value);

/** The category labels: cut to the room of their band, one in every few when they would overlap. */
const bandLabels = (categories: readonly string[], band: number) => {
	const longest = Math.max(0, ...categories.map((label) => label.length));
	const wanted = Math.min(longest, 6) * CHAR_WIDTH + 8;
	const every = Math.max(Math.ceil(wanted / Math.max(band, 1)), 1);
	const fits = Math.max(Math.floor((band * every - 4) / CHAR_WIDTH), 3);

	return categories.map((label, index) =>
		index % every === 0 ? truncate(label, fits) : undefined,
	);
};

/**
 * Where every point and line of a LineChart goes: the value axis in round ticks
 * (from zero, or fitted to the data), a point over the middle of the band of its
 * category, each series a line broken where a value is missing, the references
 * across the plot.
 *
 * @param options - the data, the references and the size of the drawing
 *
 * @returns the layout, in px from the top-left corner
 */
export const lineLayout = ({
	categories,
	formatValue,
	height,
	references,
	series,
	width,
	zero,
}: {
	categories: readonly string[];
	height: number;
	references: readonly LineReference[];
	series: readonly LineSeries[];
	width: number;
	/** Whether the axis includes zero; without it, it is fitted to the data. */
	zero: boolean;
	formatValue: (value: number) => string;
}): LineLayout => {
	const shown = [
		...series.flatMap((serie) =>
			categories.map((_, category) => serie.values[category]),
		),
		...references.flatMap((reference) => [reference.from, reference.to]),
		...(zero ? [0] : []),
	].filter(isValue);
	const values = niceScale(Math.min(...shown), Math.max(...shown));
	const [foot, top] = [values[0], values.at(-1) ?? 1];
	const tickLabels = values.map(formatValue);
	const widest = Math.max(...tickLabels.map((label) => label.length));
	const plot = {
		bottom: height - 28,
		left: widest * CHAR_WIDTH + 12,
		right: width - 8,
		top: 12,
	};
	const band = (plot.right - plot.left) / Math.max(categories.length, 1);
	const xOf = (category: number) => plot.left + band * (category + 0.5);
	const yOf = (value: number) =>
		plot.bottom -
		((value - foot) / (top - foot)) * (plot.bottom - plot.top);
	const points = series.map((serie) =>
		categories.map((_, category) => {
			const value = serie.values[category];

			return isValue(value)
				? { value, x: xOf(category), y: yOf(value) }
				: undefined;
		}),
	);
	const baseline = yOf(Math.min(Math.max(0, foot), top));
	const labels = bandLabels(categories, band);

	return {
		baseline,
		hasMarkers: band >= MARKER_ROOM,
		plot,
		bands: categories.map((_, category) => ({
			center: xOf(category),
			label: labels[category],
		})),
		lines: points.map((line) => {
			const runs = lineRuns(line).filter((run) => run.length > 1);

			return {
				areas: runs.map((run) => areaPath(run, baseline)),
				paths: runs.map(linePath),
			};
		}),
		marks: categories.flatMap((_, category) =>
			points.flatMap((line, index) => {
				const point = line[category];

				return point ? [{ category, series: index, ...point }] : [];
			}),
		),
		references: references.map(({ from, to = from }) => ({
			bottom: yOf(Math.min(from, to)),
			top: yOf(Math.max(from, to)),
		})),
		ticks: values.map((value, index) => ({
			at: yOf(value),
			label: tickLabels[index],
			value,
		})),
	};
};

/** What a Sparkline says of its values: the ends and the extremes. */
export interface SparklineStats {
	first: number;
	last: number;
	max: number;
	min: number;
}

/**
 * What a Sparkline draws: its values spread over the width and scaled to their
 * own range (equal ones, a line through the middle), the line broken where a
 * value is missing.
 *
 * @param options - the values and the box, `inset` the room kept inside its edges
 *
 * @returns the paths, the lone points, the last point and the figures; no figures without a value
 */
export const sparkline = ({
	height,
	inset,
	values,
	width,
}: {
	height: number;
	inset: number;
	values: readonly (number | null)[];
	width: number;
}): {
	dots: LinePoint[];
	paths: string[];
	last?: LinePoint;
	stats?: SparklineStats;
} => {
	const numbers = values.filter(isValue);

	if (numbers.length === 0) return { dots: [], paths: [] };

	const [min, max] = [Math.min(...numbers), Math.max(...numbers)];
	const step = (width - 2 * inset) / Math.max(values.length - 1, 1);
	const points = values.map((value, index) =>
		isValue(value)
			? {
					x: px(
						values.length === 1 ? width / 2 : inset + step * index,
					),
					y: px(
						max === min
							? height / 2
							: height -
									inset -
									((value - min) / (max - min)) *
										(height - 2 * inset),
					),
				}
			: undefined,
	);
	const runs = lineRuns(points);

	return {
		dots: runs.filter((run) => run.length === 1).map(([point]) => point),
		last: runs.at(-1)?.at(-1),
		paths: runs.filter((run) => run.length > 1).map(linePath),
		stats: {
			first: numbers[0],
			last: numbers.at(-1) ?? numbers[0],
			max,
			min,
		},
	};
};
