import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	arcPath,
	barLayout,
	donutSlices,
	niceTicks,
	truncate,
} from './chart.model.ts';

inChile();

const format = String;

describe(niceTicks, () => {
	// tests
	test.each([
		[87, [0, 25, 50, 75, 100]],
		[4, [0, 1, 2, 3, 4]],
		[1200, [0, 500, 1000, 1500]],
		[0.9, [0, 0.25, 0.5, 0.75, 1]],
		[100, [0, 25, 50, 75, 100]],
		[9, [0, 2.5, 5, 7.5, 10]],
	])('steps %d in round ticks', (max, ticks) => {
		expect(niceTicks(max)).toStrictEqual(ticks);
	});

	test('gives an axis of one for nothing to show', () => {
		expect(niceTicks(0)).toStrictEqual([0, 1]);
		expect(niceTicks(Number.NaN)).toStrictEqual([0, 1]);
	});
});

describe(truncate, () => {
	// tests
	test('cuts what does not fit, with an ellipsis', () => {
		expect(truncate('Maipú', 10)).toBe('Maipú');
		expect(truncate('Puente Alto', 6)).toBe('Puent…');
	});
});

describe(arcPath, () => {
	// tests
	test('draws a quarter of a ring from the top', () => {
		expect(
			arcPath({
				cx: 100,
				cy: 100,
				end: Math.PI / 2,
				inner: 50,
				outer: 90,
				start: 0,
			}),
		).toBe(
			'M 100.000 10.000 A 90 90 0 0 1 190.000 100.000 L 150.000 100.000 A 50 50 0 0 0 100.000 50.000 Z',
		);
	});

	test('marks an arc over half a turn as the large one', () => {
		expect(
			arcPath({ cx: 0, cy: 0, end: 4, inner: 1, outer: 2, start: 0 }),
		).toContain('A 2 2 0 1 1');
	});

	test('draws a whole ring in two halves', () => {
		const path = arcPath({
			cx: 0,
			cy: 0,
			end: 2 * Math.PI,
			inner: 1,
			outer: 2,
			start: 0,
		});

		expect(path.match(/M /gu)).toHaveLength(2);
	});
});

describe(donutSlices, () => {
	// tests
	test('shares the turn in the order given, skipping what is zero', () => {
		const slices = donutSlices([30, 0, 10]);

		expect(slices.map((slice) => [slice.index, slice.share])).toStrictEqual(
			[
				[0, 0.75],
				[2, 0.25],
			],
		);
		expect(slices[1].start).toBeCloseTo(1.5 * Math.PI);
		expect(slices[1].end).toBeCloseTo(2 * Math.PI);
	});

	test('has no slice when nothing adds up', () => {
		expect(donutSlices([0, -2])).toStrictEqual([]);
	});
});

describe(barLayout, () => {
	// tests
	const base = {
		categories: ['Ene', 'Feb'],
		formatValue: format,
		height: 228,
		horizontal: false,
		showValues: false,
		stacked: false,
		width: 400,
		series: [
			{ label: 'Abiertas', values: [40, 100] },
			{ label: 'Cerradas', values: [60, -5] },
		],
	};

	test('stands the series side by side in each band, from zero', () => {
		const { marks, plot, ticks } = barLayout(base);

		expect(ticks.map((tick) => tick.value)).toStrictEqual([
			0, 25, 50, 75, 100,
		]);
		expect([ticks[0].at, ticks.at(-1)?.at]).toStrictEqual([
			plot.bottom,
			plot.top,
		]);
		// Feb, Abiertas: the whole axis
		expect(marks[2].height).toBeCloseTo(plot.bottom - plot.top);
		// side by side: the second series starts where the first ends
		expect(marks[1].x).toBeCloseTo(marks[0].x + marks[0].width);
		// below zero is drawn as nothing, its value kept
		expect(marks[3]).toMatchObject({ height: 0, value: -5 });
	});

	test('stacks the series, their total at the end of each stack', () => {
		const { marks, totals } = barLayout({ ...base, stacked: true });

		expect(marks[1].x).toBe(marks[0].x);
		expect(marks[1].y + marks[1].height).toBeCloseTo(marks[0].y);
		expect(totals.map((total) => total.value)).toStrictEqual([100, 100]);
		expect(totals[0].tip.y).toBeCloseTo(marks[1].y);
	});

	test('lays the bars along the width when horizontal', () => {
		const { bands, marks, plot } = barLayout({
			...base,
			categories: ['Urgencia', 'Hospitalización domiciliaria'],
			horizontal: true,
			showValues: true,
		});

		expect(marks[2].x).toBe(plot.left);
		expect(marks[2].width).toBeCloseTo(plot.right - plot.left);
		expect(marks[2].tip.x).toBeCloseTo(plot.right);
		expect(bands[1].label.endsWith('…')).toBe(true);
		expect(bands[0].center).toBeLessThan(bands[1].center);
	});

	test('keeps room over the bars for their values', () => {
		expect(
			barLayout({ ...base, showValues: true }).plot.top,
		).toBeGreaterThan(barLayout(base).plot.top);
	});
});
