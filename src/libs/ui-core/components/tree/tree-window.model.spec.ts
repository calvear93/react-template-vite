import { describe, expect, test } from 'vitest';
import { LIST_DEFAULT } from '../../internal/listbox/list-window.model.ts';
import {
	rowOffset,
	tallsBefore,
	treeLayoutOf,
	treeWindowOf,
} from './tree-window.model.ts';

const HEIGHTS = { plain: 36, tall: 44 };

/** A tree of plain rows. */
const plain = (count: number) =>
	tallsBefore(Array.from({ length: count }, () => false));

describe(tallsBefore, () => {
	test('counts the tall rows before each one, and before the end', () => {
		expect(tallsBefore([false, true, false])).toStrictEqual([0, 0, 1, 1]);
		expect(tallsBefore([])).toStrictEqual([0]);
	});
});

describe(rowOffset, () => {
	test('adds the height of each row before, tall or not', () => {
		const talls = tallsBefore([true, false, true, false]);

		expect(
			[0, 1, 2, 3, 4].map((at) => rowOffset(at, talls, HEIGHTS)),
		).toStrictEqual([0, 44, 80, 124, 160]);
	});
});

describe(treeWindowOf, () => {
	test('draws the first rows while the tree has no size', () => {
		expect(
			treeWindowOf({
				heights: HEIGHTS,
				scrollTop: 0,
				talls: plain(5000),
				viewport: 0,
			}),
		).toStrictEqual({ end: LIST_DEFAULT, start: 0 });
	});

	test('draws the rows in sight and a few around, by steps', () => {
		expect(
			treeWindowOf({
				heights: HEIGHTS,
				scrollTop: 36 * 1000,
				talls: plain(5000),
				viewport: 360,
			}),
		).toStrictEqual({ end: 1024, start: 992 });
	});

	test('counts the tall rows above the scroll', () => {
		// 100 tall rows, then plain ones: the scroll is at the row 100 + 10
		const talls = tallsBefore(
			Array.from({ length: 1000 }, (_, at) => at < 100),
		);

		expect(
			treeWindowOf({
				heights: HEIGHTS,
				scrollTop: 100 * 44 + 10 * 36,
				talls,
				viewport: 360,
			}),
		).toStrictEqual({ end: 136, start: 96 });
	});

	test('draws its first rows while it is below what is in sight, its last ones once above', () => {
		const talls = plain(1000);

		expect(
			treeWindowOf({
				heights: HEIGHTS,
				scrollTop: -5000,
				talls,
				viewport: 400,
			}),
		).toStrictEqual({ end: 16, start: 0 });
		expect(
			treeWindowOf({
				heights: HEIGHTS,
				scrollTop: 90_000,
				talls,
				viewport: 400,
			}),
		).toStrictEqual({ end: 1000, start: 992 });
	});

	test('keeps its last rows when the scroll is past a shorter tree', () => {
		expect(
			treeWindowOf({
				heights: HEIGHTS,
				scrollTop: 36 * 500,
				talls: plain(10),
				viewport: 360,
			}),
		).toStrictEqual({ end: 10, start: 0 });
	});
});

describe(treeLayoutOf, () => {
	test('draws the window with the room of the rows before and after it', () => {
		expect(
			treeLayoutOf({ end: 4, start: 2 }, [], plain(10), HEIGHTS),
		).toStrictEqual([{ gap: 72 }, { row: 2 }, { row: 3 }, { gap: 6 * 36 }]);
	});

	test('keeps the pinned rows in the page, each once and in order', () => {
		expect(
			treeLayoutOf(
				{ end: 4, start: 2 },
				[9, 0, 3, undefined, 9, 40],
				plain(10),
				HEIGHTS,
			),
		).toStrictEqual([
			{ row: 0 },
			{ gap: 36 },
			{ row: 2 },
			{ row: 3 },
			{ gap: 5 * 36 },
			{ row: 9 },
		]);
	});

	test('gives a tall row its height in the room it leaves', () => {
		const talls = tallsBefore([true, true, false, false]);

		expect(
			treeLayoutOf({ end: 4, start: 2 }, [], talls, HEIGHTS),
		).toStrictEqual([{ gap: 88 }, { row: 2 }, { row: 3 }]);
	});

	test('draws a whole tree with no room at all', () => {
		expect(
			treeLayoutOf({ end: 2, start: 0 }, [0], plain(2), HEIGHTS),
		).toStrictEqual([{ row: 0 }, { row: 1 }]);
	});
});
