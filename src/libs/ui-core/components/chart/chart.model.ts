/** About how wide a character of the chart's text is, in px: to fit labels without measuring. */
export const CHAR_WIDTH = 7;

/**
 * The ticks of an axis from zero: round steps (1, 2, 2.5 or 5 times a power of
 * ten) up to the first one at or over the largest value.
 *
 * @example
 * ```ts
 * niceTicks(87); // [0, 25, 50, 75, 100]
 * ```
 *
 * @param max - the largest value the axis shows
 * @param count - about how many steps
 *
 * @returns the ticks, the last one the top of the axis
 */
export const niceTicks = (max: number, count = 4) => {
	if (Number.isNaN(max) || max <= 0) return [0, 1];

	const rough = max / count;
	const magnitude = 10 ** Math.floor(Math.log10(rough));
	const factor =
		[1, 2, 2.5, 5].find((candidate) => rough <= candidate * magnitude) ??
		10;
	const step = factor * magnitude;
	const steps = Math.ceil(max / step - 1e-9);

	return Array.from({ length: steps + 1 }, (_, index) =>
		Number((index * step).toPrecision(12)),
	);
};

/**
 * A text cut to a number of characters, with an ellipsis when it is.
 *
 * @param text - the text
 * @param max - the characters that fit
 *
 * @returns the text, or its start and «…»
 */
export const truncate = (text: string, max: number) =>
	text.length <= max ? text : `${text.slice(0, Math.max(max - 1, 1))}…`;

/** A point on a circle, the angle in radians clockwise from the top. */
const pointAt = (cx: number, cy: number, radius: number, angle: number) =>
	`${(cx + radius * Math.sin(angle)).toFixed(3)} ${(cy - radius * Math.cos(angle)).toFixed(3)}`;

/**
 * The path of a slice of a ring, clockwise from the top. A whole ring is drawn in
 * two halves: an arc cannot end where it starts.
 *
 * @param ring - the centre, the outer and inner radius, and the angles (radians) it spans
 *
 * @returns the `d` of a path
 */
export const arcPath = ({
	cx,
	cy,
	end,
	inner,
	outer,
	start,
}: {
	cx: number;
	cy: number;
	end: number;
	inner: number;
	outer: number;
	start: number;
}): string => {
	if (end - start >= 2 * Math.PI - 1e-6) {
		const middle = start + Math.PI;

		return `${arcPath({ cx, cy, end: middle, inner, outer, start })} ${arcPath({ cx, cy, end, inner, outer, start: middle })}`;
	}

	const large = end - start > Math.PI ? 1 : 0;

	return [
		`M ${pointAt(cx, cy, outer, start)}`,
		`A ${outer} ${outer} 0 ${large} 1 ${pointAt(cx, cy, outer, end)}`,
		`L ${pointAt(cx, cy, inner, end)}`,
		`A ${inner} ${inner} 0 ${large} 0 ${pointAt(cx, cy, inner, start)}`,
		'Z',
	].join(' ');
};

/** A slice of a donut: the place of its value, its share and the angles it spans. */
export interface DonutSlice {
	end: number;
	index: number;
	share: number;
	start: number;
}

/**
 * The slices of a donut, clockwise from the top in the order given; a value of
 * zero or less takes none.
 *
 * @param values - the values
 *
 * @returns the slices; none when nothing adds up over zero
 */
export const donutSlices = (values: readonly number[]): DonutSlice[] => {
	const total = values.reduce((sum, value) => sum + Math.max(value, 0), 0);
	const slices: DonutSlice[] = [];
	let start = 0;

	if (total <= 0) return slices;

	for (const [index, value] of values.entries()) {
		if (Number.isNaN(value) || value <= 0) continue;

		const share = value / total;
		const end = start + share * 2 * Math.PI;

		slices.push({ end, index, share, start });
		start = end;
	}

	return slices;
};

/** A series of a bar chart: its name and a value per category. */
export interface BarSeries {
	label: string;
	values: readonly number[];
	/** Any CSS colour; without it, the chart palette in its place. */
	color?: string;
}

/** A bar of a BarChart, placed: where it is, and where its tooltip hangs. */
export interface BarMark {
	category: number;
	height: number;
	series: number;
	/** The end of the bar, where its value and its tooltip go. */
	tip: { x: number; y: number };
	value: number;
	width: number;
	x: number;
	y: number;
}

/** What a BarChart draws, in the units of its viewBox (px). */
export interface BarLayout {
	/** The place of each category along its axis: its centre, its label cut to fit. */
	bands: { center: number; label: string }[];
	marks: BarMark[];
	plot: { bottom: number; left: number; right: number; top: number };
	/** Each tick of the value axis: its value and its place along the axis. */
	ticks: { at: number; label: string; value: number }[];
	/** The end of each stack, for its total. */
	totals: { tip: { x: number; y: number }; value: number }[];
}

/** The share of a band its bars take; the rest is the gap between categories. */
const BAND_FILL = 0.7;

/** A value as a bar draws it: nothing below zero, nothing that is not a number. */
const drawn = (value: number | undefined) =>
	Number.isFinite(value) ? Math.max(value ?? 0, 0) : 0;

/** The box the bars are drawn in: room left for the labels of both axes. */
const plotArea = ({
	categories,
	height,
	horizontal,
	showValues,
	widest,
	width,
}: {
	categories: readonly string[];
	height: number;
	horizontal: boolean;
	showValues: boolean;
	/** The characters of the longest tick label. */
	widest: number;
	width: number;
}): BarLayout['plot'] => {
	if (!horizontal)
		return {
			bottom: height - 28,
			left: widest * CHAR_WIDTH + 12,
			right: width - 8,
			top: showValues ? 24 : 12,
		};

	const longest = Math.max(...categories.map((label) => label.length), 4);
	// room for the value at the end of a bar, or for half the last tick label
	const end = showValues
		? CHAR_WIDTH * (widest + 1)
		: (CHAR_WIDTH * widest) / 2 + 4;

	return {
		bottom: height - 24,
		left: Math.min(longest * CHAR_WIDTH + 12, width * 0.4),
		right: width - end,
		top: 8,
	};
};

/**
 * The function that places a bar: from `from` to `from + size` along the values,
 * `offset` across its band, with the point at its end where its tooltip hangs.
 */
const placer =
	({
		band,
		group,
		horizontal,
		plot,
		thickness,
	}: {
		band: number;
		group: number;
		horizontal: boolean;
		plot: BarLayout['plot'];
		thickness: number;
	}) =>
	(category: number, offset: number, from: number, size: number) => {
		const across = band * category + (band - group) / 2 + offset;

		return horizontal
			? {
					height: thickness,
					width: size,
					x: plot.left + from,
					y: plot.top + across,
					tip: {
						x: plot.left + from + size,
						y: plot.top + across + thickness / 2,
					},
				}
			: {
					height: size,
					width: thickness,
					x: plot.left + across,
					y: plot.bottom - from - size,
					tip: {
						x: plot.left + across + thickness / 2,
						y: plot.bottom - from - size,
					},
				};
	};

/** Every bar placed, category by category, and the end of each stack. */
const placeBars = ({
	categories,
	length,
	place,
	series,
	stacked,
	sums,
	thickness,
}: {
	categories: readonly string[];
	place: ReturnType<typeof placer>;
	series: readonly BarSeries[];
	stacked: boolean;
	sums: readonly number[];
	thickness: number;
	length: (value: number) => number;
}) => {
	const marks: BarMark[] = [];
	const totals: BarLayout['totals'] = [];

	for (const category of categories.keys()) {
		let from = 0;

		for (const [index, serie] of series.entries()) {
			const size = length(drawn(serie.values[category]));

			marks.push({
				category,
				series: index,
				value: serie.values[category] ?? 0,
				...place(
					category,
					stacked ? 0 : thickness * index,
					stacked ? from : 0,
					size,
				),
			});

			if (stacked) from += size;
		}

		if (stacked)
			totals.push({
				tip: place(category, 0, 0, from).tip,
				value: sums[category],
			});
	}

	return { marks, totals };
};

/**
 * Where every bar of a BarChart goes: the value axis from zero to round ticks,
 * the categories in bands, the series side by side in each (or stacked), the
 * labels cut to the room they have. Values under zero are drawn as zero.
 *
 * @param options - the data, the shape and the size of the drawing
 *
 * @returns the layout, in px from the top-left corner
 */
export const barLayout = ({
	categories,
	formatValue,
	height,
	horizontal,
	series,
	showValues,
	stacked,
	width,
}: {
	categories: readonly string[];
	height: number;
	horizontal: boolean;
	series: readonly BarSeries[];
	showValues: boolean;
	stacked: boolean;
	width: number;
	formatValue: (value: number) => string;
}): BarLayout => {
	const sums = categories.map((_, category) =>
		series.reduce((sum, serie) => sum + drawn(serie.values[category]), 0),
	);
	const highest = Math.max(
		0,
		...(stacked
			? sums
			: series.flatMap((serie) => serie.values.map(drawn))),
	);
	const values = niceTicks(highest);
	const top = values.at(-1) ?? 1;
	const tickLabels = values.map(formatValue);
	const widest = Math.max(...tickLabels.map((label) => label.length));
	const plot = plotArea({
		categories,
		height,
		horizontal,
		showValues,
		widest,
		width,
	});
	const [valueSpan, bandSpan] = horizontal
		? [plot.right - plot.left, plot.bottom - plot.top]
		: [plot.bottom - plot.top, plot.right - plot.left];
	const band = bandSpan / Math.max(categories.length, 1);
	const group = band * BAND_FILL;
	const thickness = stacked ? group : group / Math.max(series.length, 1);
	const length = (value: number) => (value / top) * valueSpan;
	const fits = Math.max(
		Math.floor((horizontal ? plot.left - 12 : band) / CHAR_WIDTH),
		3,
	);
	const place = placer({ band, group, horizontal, plot, thickness });
	const { marks, totals } = placeBars({
		categories,
		length,
		place,
		series,
		stacked,
		sums,
		thickness,
	});

	return {
		marks,
		plot,
		totals,
		bands: categories.map((label, category) => ({
			label: truncate(label, fits),
			center:
				(horizontal ? plot.top : plot.left) +
				band * category +
				band / 2,
		})),
		ticks: values.map((value, index) => ({
			label: tickLabels[index],
			value,
			at: horizontal
				? plot.left + length(value)
				: plot.bottom - length(value),
		})),
	};
};
