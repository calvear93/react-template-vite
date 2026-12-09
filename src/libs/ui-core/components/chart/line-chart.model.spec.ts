import { describe, expect, test } from 'vitest';
import { niceTicks } from './chart.model.ts';
import {
	areaPath,
	lineLayout,
	linePath,
	lineRuns,
	MARKER_SHAPES,
	markerPath,
	niceScale,
	sparkline,
} from './line-chart.model.ts';

const format = String;

describe(niceScale, () => {
	// tests
	test('gives the ticks of an axis from zero when it starts there', () => {
		expect(niceScale(0, 87)).toStrictEqual(niceTicks(87));
		expect(niceScale(0, 0)).toStrictEqual([0, 1]);
	});

	test.each([
		[62, 148, [50, 75, 100, 125, 150]],
		[36.2, 38.9, [36, 37, 38, 39]],
		[-5, 100, [-50, 0, 50, 100]],
		[-30, -4, [-30, -20, -10, 0]],
	])('steps from %d to %d in round ticks', (min, max, ticks) => {
		expect(niceScale(min, max)).toStrictEqual(ticks);
	});

	test('opens room around a single value', () => {
		const ticks = niceScale(37, 37);

		expect(ticks[0]).toBeLessThan(37);
		expect(ticks.at(-1)).toBeGreaterThan(37);
	});

	test('gives an axis of one for nothing to show', () => {
		expect(niceScale(Number.NaN, Number.NaN)).toStrictEqual([0, 1]);
		expect(
			niceScale(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
		).toStrictEqual([0, 1]);
	});
});

describe(lineRuns, () => {
	// tests
	test('breaks the points where one is missing', () => {
		const a = { x: 0, y: 0 };
		const b = { x: 1, y: 1 };
		const c = { x: 3, y: 3 };

		expect(lineRuns([a, b, undefined, c, undefined])).toStrictEqual([
			[a, b],
			[c],
		]);
		expect(lineRuns([undefined])).toStrictEqual([]);
	});
});

describe(linePath, () => {
	// tests
	test('joins the points of a run with straight segments', () => {
		expect(
			linePath([
				{ x: 10, y: 20 },
				{ x: 30.456, y: 5 },
			]),
		).toBe('M 10 20 L 30.46 5');
	});
});

describe(areaPath, () => {
	// tests
	test('closes a run down to the baseline', () => {
		expect(
			areaPath(
				[
					{ x: 10, y: 20 },
					{ x: 30, y: 5 },
				],
				100,
			),
		).toBe('M 10 20 L 30 5 L 30 100 L 10 100 Z');
	});
});

describe(markerPath, () => {
	// tests
	test('draws a different shape in each of the first places, then again', () => {
		const shapes = MARKER_SHAPES.map((_, index) => markerPath(index, 4));

		expect(new Set(shapes).size).toBe(MARKER_SHAPES.length);
		expect(markerPath(MARKER_SHAPES.length, 4)).toBe(shapes[0]);
		expect(shapes[0]).toContain('a 4 4');
	});
});

describe(lineLayout, () => {
	// tests
	const base = {
		categories: ['Ene', 'Feb', 'Mar', 'Abr'],
		formatValue: format,
		height: 228,
		references: [],
		width: 400,
		zero: true,
		series: [
			{ label: 'Ingresadas', values: [40, 100, null, 60] },
			{ label: 'Cerradas', values: [20, 50, 75, 0] },
		],
	};

	test('places a point per value, category by category', () => {
		const { bands, marks, plot } = lineLayout(base);

		// the missing value takes no point
		expect(marks.map((mark) => [mark.category, mark.series])).toStrictEqual(
			[
				[0, 0],
				[0, 1],
				[1, 0],
				[1, 1],
				[2, 1],
				[3, 0],
				[3, 1],
			],
		);
		expect(marks[2]).toMatchObject({ value: 100, x: bands[1].center });
		expect(marks[2].y).toBeCloseTo(plot.top);
		expect(marks[6].y).toBeCloseTo(plot.bottom);
		expect(bands.map((band) => band.label)).toStrictEqual(base.categories);
	});

	test('starts the axis at zero, in round ticks', () => {
		const { baseline, plot, ticks } = lineLayout(base);

		expect(ticks.map((tick) => tick.value)).toStrictEqual([
			0, 25, 50, 75, 100,
		]);
		expect([ticks[0].at, ticks.at(-1)?.at]).toStrictEqual([
			plot.bottom,
			plot.top,
		]);
		expect(baseline).toBe(plot.bottom);
	});

	test('breaks the line of a series where a value is missing', () => {
		const { lines } = lineLayout(base);

		expect(lines[0].paths).toHaveLength(1);
		expect(lines[0].paths[0].match(/L /gu)).toHaveLength(1);
		expect(lines[1].paths[0].match(/L /gu)).toHaveLength(3);
		expect(lines[1].areas[0].endsWith('Z')).toBe(true);
	});

	test('fits the axis to the data when it need not start at zero', () => {
		const { baseline, plot, ticks } = lineLayout({
			...base,
			series: [{ label: 'Sistólica', values: [118, 148, 126, 62] }],
			zero: false,
		});

		expect(ticks.map((tick) => tick.value)).toStrictEqual([
			50, 75, 100, 125, 150,
		]);
		// no zero on the axis: an area ends at its foot
		expect(baseline).toBe(plot.bottom);
	});

	test('draws under zero, the baseline where zero is', () => {
		const { baseline, marks, plot } = lineLayout({
			...base,
			series: [{ label: 'Variación', values: [-50, 50] }],
		});

		expect(baseline).toBeCloseTo((plot.top + plot.bottom) / 2);
		expect(marks[0].y).toBeCloseTo(plot.bottom);
	});

	test('places the references, the axis wide enough for them', () => {
		const { plot, references, ticks } = lineLayout({
			...base,
			references: [{ from: 150, to: 200 }, { from: 100 }],
		});

		expect(ticks.at(-1)?.value).toBe(200);
		expect(references[0].top).toBeCloseTo(plot.top);
		expect(references[0].bottom).toBeGreaterThan(references[0].top);
		expect(references[1].top).toBe(references[1].bottom);
	});

	test('skips the labels that do not fit, and the markers of crowded points', () => {
		const days = Array.from({ length: 60 }, (_, day) => `Día ${day + 1}`);
		const { bands, hasMarkers } = lineLayout({
			...base,
			categories: days,
			series: [{ label: 'Pulso', values: days.map((_, day) => day) }],
		});

		expect(hasMarkers).toBe(false);
		expect(bands[0].label).toBeDefined();
		expect(bands[1].label).toBeUndefined();
		expect(bands.filter((band) => band.label).length).toBeLessThan(12);
		expect(lineLayout(base).hasMarkers).toBe(true);
	});

	test('has an axis and no point without data', () => {
		const { lines, marks, ticks } = lineLayout({
			...base,
			categories: [],
			series: [{ label: 'Vacía', values: [null, Number.NaN] }],
		});

		expect(marks).toStrictEqual([]);
		expect(lines[0].paths).toStrictEqual([]);
		expect(ticks.map((tick) => tick.value)).toStrictEqual([0, 1]);
	});
});

describe(sparkline, () => {
	// tests
	const box = { height: 24, inset: 2, width: 96 };

	test('spreads the values over the width, scaled to their own range', () => {
		const { last, paths, stats } = sparkline({
			...box,
			values: [10, 30, 20],
		});

		expect(paths).toStrictEqual(['M 2 22 L 48 2 L 94 12']);
		expect(last).toStrictEqual({ x: 94, y: 12 });
		expect(stats).toStrictEqual({ first: 10, last: 20, max: 30, min: 10 });
	});

	test('breaks where a value is missing, a lone one left as a dot', () => {
		const { dots, last, paths, stats } = sparkline({
			...box,
			values: [null, 4, 8, null, 6, null],
		});

		expect(paths).toHaveLength(1);
		expect(dots).toHaveLength(1);
		expect(last).toStrictEqual(dots[0]);
		expect(stats).toStrictEqual({ first: 4, last: 6, max: 8, min: 4 });
	});

	test('draws equal values as a line through the middle', () => {
		expect(sparkline({ ...box, values: [5, 5] }).paths).toStrictEqual([
			'M 2 12 L 94 12',
		]);
	});

	test('has nothing to draw without a value', () => {
		expect(sparkline({ ...box, values: [null] })).toStrictEqual({
			dots: [],
			paths: [],
		});
	});
});
