import { describe, expect, test } from 'vitest';
import {
	ROW_HEIGHT,
	segmentsOf,
	WINDOW_DEFAULT,
	WINDOW_THRESHOLD,
	windowOf,
} from './grid-window.model.ts';

const metrics = (count: number, scrollTop = 0, viewport = 410) => ({
	count,
	rowHeight: ROW_HEIGHT,
	scrollTop,
	viewport,
});

describe('grid-window.model', () => {
	test('draws a grid of up to a hundred rows whole, wherever its scroll is', () => {
		expect(windowOf(metrics(WINDOW_THRESHOLD, 2000))).toStrictEqual({
			end: WINDOW_THRESHOLD,
			start: 0,
		});
	});

	test('draws the first rows of a long grid that has no size yet', () => {
		expect(windowOf(metrics(5000, 0, 0))).toStrictEqual({
			end: WINDOW_DEFAULT,
			start: 0,
		});
		expect(windowOf({ ...metrics(30_000), rowHeight: 0 }).start).toBe(0);
	});

	test('draws the rows in sight and a few around them', () => {
		const { end, start } = windowOf(metrics(5000, 100 * ROW_HEIGHT));

		// ten rows in sight from the row 100, and at least eight more each way
		expect(start).toBeLessThanOrEqual(92);
		expect(end).toBeGreaterThanOrEqual(118);
		expect(end - start).toBeLessThan(50);
	});

	test('keeps the same window while the scroll stays among the rows it has', () => {
		const at = (row: number) => windowOf(metrics(5000, row * ROW_HEIGHT));

		expect(at(101)).toStrictEqual(at(100));
		expect(at(140)).not.toStrictEqual(at(100));
	});

	test('never goes past the ends of the grid', () => {
		expect(windowOf(metrics(5000, 0)).start).toBe(0);
		expect(windowOf(metrics(5000, 5000 * ROW_HEIGHT)).end).toBe(5000);
		// a scroll left past the end (rows were removed) still draws the last ones
		expect(windowOf(metrics(200, 9000 * ROW_HEIGHT)).start).toBe(199);
	});

	test('draws the window with the room of the rows before and after it', () => {
		expect(segmentsOf({ end: 40, start: 16 }, 100, [])).toStrictEqual([
			{ gap: 16, start: 0 },
			{ end: 40, start: 16 },
			{ gap: 60, start: 40 },
		]);
		expect(segmentsOf({ end: 100, start: 0 }, 100, [])).toStrictEqual([
			{ end: 100, start: 0 },
		]);
	});

	test('keeps a row out of the window in the page, with its neighbours', () => {
		expect(
			segmentsOf({ end: 40, start: 16 }, 100, [70, undefined]),
		).toStrictEqual([
			{ gap: 16, start: 0 },
			{ end: 40, start: 16 },
			{ gap: 29, start: 40 },
			{ end: 72, start: 69 },
			{ gap: 28, start: 72 },
		]);
		// before the window, at the very start
		expect(segmentsOf({ end: 40, start: 16 }, 100, [0])[0]).toStrictEqual({
			end: 2,
			start: 0,
		});
	});

	test('draws once a row that is in the window already, or next to it, or out of the grid', () => {
		const whole = [
			{ gap: 16, start: 0 },
			{ end: 40, start: 16 },
			{ gap: 60, start: 40 },
		];

		expect(segmentsOf({ end: 40, start: 16 }, 100, [20, 20])).toStrictEqual(
			whole,
		);
		expect(
			segmentsOf({ end: 40, start: 16 }, 100, [-1, 100]),
		).toStrictEqual(whole);
		// the row after the window joins it: no gap of nothing between them
		expect(segmentsOf({ end: 40, start: 16 }, 100, [40])).toStrictEqual([
			{ gap: 16, start: 0 },
			{ end: 40, start: 16 },
			{ end: 42, start: 40 },
			{ gap: 58, start: 42 },
		]);
	});
});
