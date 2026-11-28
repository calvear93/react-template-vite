import { describe, expect, test } from 'vitest';
import {
	LIST_DEFAULT,
	listLayoutOf,
	listRows,
	listWindowOf,
} from './list-window.model.ts';

describe(listRows, () => {
	test('puts the heading of a group before its options, and numbers each set', () => {
		expect(
			listRows([
				{ count: 1 },
				{ count: 2, group: 1, heading: true },
				{ count: 1 },
			]),
		).toStrictEqual([
			{ index: 0, position: 1, size: 2 },
			{ group: 1, heading: true },
			{ group: 1, index: 1, position: 1, size: 2 },
			{ group: 1, index: 2, position: 2, size: 2 },
			{ index: 3, position: 2, size: 2 },
		]);
	});

	test('draws no heading for a group without one', () => {
		expect(listRows([{ count: 1, group: 0 }])).toStrictEqual([
			{ group: 0, index: 0, position: 1, size: 1 },
		]);
	});
});

describe(listWindowOf, () => {
	test('draws the first rows while the list has no size', () => {
		expect(
			listWindowOf({
				count: 5000,
				rowHeight: 36,
				scrollTop: 0,
				viewport: 0,
			}),
		).toStrictEqual({ end: LIST_DEFAULT, start: 0 });
	});

	test('draws the rows in sight and a few around, by steps', () => {
		expect(
			listWindowOf({
				count: 5000,
				rowHeight: 36,
				scrollTop: 36 * 1000,
				viewport: 360,
			}),
		).toStrictEqual({ end: 1024, start: 992 });
	});

	test('keeps its last rows when the scroll is past a shorter list', () => {
		expect(
			listWindowOf({
				count: 10,
				rowHeight: 36,
				scrollTop: 36 * 500,
				viewport: 360,
			}),
		).toStrictEqual({ end: 10, start: 9 });
	});
});

describe(listLayoutOf, () => {
	const rows = listRows([
		{ count: 3, group: 0, heading: true },
		{ count: 3, group: 1, heading: true },
		{ count: 3 },
	]);

	test('keeps the room of the rows out of the window, inside their group', () => {
		expect(listLayoutOf(rows, { end: 6, start: 3 }, [])).toStrictEqual([
			{ group: 0, pieces: [{ row: 0 }, { gap: 2 }, { row: 3 }] },
			{ group: 1, pieces: [{ row: 4 }, { row: 5 }, { gap: 2 }] },
			{ gap: 3 },
		]);
	});

	test('keeps the option the keys are on and the heading of its group', () => {
		expect(listLayoutOf(rows, { end: 2, start: 0 }, [6])).toStrictEqual([
			{ group: 0, pieces: [{ row: 0 }, { row: 1 }, { gap: 2 }] },
			{
				group: 1,
				pieces: [{ row: 4 }, { gap: 1 }, { row: 6 }, { gap: 1 }],
			},
			{ gap: 3 },
		]);
	});

	test('draws options outside a group at the top level', () => {
		expect(
			listLayoutOf(listRows([{ count: 5 }]), { end: 2, start: 0 }, [
				4,
				undefined,
			]),
		).toStrictEqual([{ row: 0 }, { row: 1 }, { gap: 2 }, { row: 4 }]);
	});
});
