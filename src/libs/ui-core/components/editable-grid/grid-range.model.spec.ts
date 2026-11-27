import { describe, expect, test } from 'vitest';
import {
	cellMark,
	clampCell,
	isInRange,
	isMultiRange,
	isSameCell,
	patternRow,
	rangeOf,
	reachOf,
	rowMask,
} from './grid-range.model.ts';

const RANGE = { bottom: 4, left: 1, right: 3, top: 2 };
const ONE = { bottom: 2, left: 1, right: 1, top: 2 };

describe('grid-range.model', () => {
	test('tells the rectangle of a selection, whichever way it was dragged', () => {
		expect(rangeOf(null)).toBeUndefined();
		expect(
			rangeOf({ anchor: { col: 3, row: 4 }, focus: { col: 1, row: 2 } }),
		).toStrictEqual(RANGE);
	});

	test('tells whether a range has several cells', () => {
		expect(
			[undefined, ONE, RANGE].map((range) => isMultiRange(range)),
		).toStrictEqual([false, false, true]);
	});

	test('tells whether a range holds a cell', () => {
		expect(isInRange(RANGE, 3, 2)).toBe(true);
		expect(isInRange(RANGE, 5, 2)).toBe(false);
		expect(isInRange(RANGE, 3, 0)).toBe(false);
		expect(isInRange(undefined, 3, 2)).toBe(false);
	});

	test('tells two cells apart', () => {
		expect(isSameCell({ col: 1, row: 2 }, { col: 1, row: 2 })).toBe(true);
		expect(isSameCell({ col: 1, row: 2 }, { col: 2, row: 2 })).toBe(false);
		expect(isSameCell({ col: 1, row: 2 }, null)).toBe(false);
	});

	test('keeps a cell inside the grid', () => {
		expect(clampCell({ col: 9, row: -3 }, 10, 4)).toStrictEqual({
			col: 3,
			row: 0,
		});
		expect(clampCell({ col: -1, row: 99 }, 10, 4)).toStrictEqual({
			col: 0,
			row: 9,
		});
	});

	test('draws nothing out of the selection, nor for a selection of one cell', () => {
		expect(rowMask(undefined, null, 0)).toBe(0);
		expect(rowMask(RANGE, null, 1)).toBe(0);
		expect(rowMask(ONE, null, 2)).toBe(0);
		expect(cellMark(0, 2)).toStrictEqual({
			isPreview: false,
			isSelected: false,
			range: undefined,
		});
	});

	test('draws the cells of a block with the edges they are at', () => {
		const [top, middle, bottom] = [2, 3, 4].map((row) =>
			rowMask(RANGE, null, row),
		);

		expect(
			[
				cellMark(top, 1),
				cellMark(top, 2),
				cellMark(middle, 3),
				cellMark(bottom, 3),
			].map((mark) => mark.range),
		).toStrictEqual([
			'in top left',
			'in top',
			'in right',
			'in right bottom',
		]);
		expect(cellMark(middle, 0).isSelected).toBe(false);
		expect(cellMark(middle, 4).isSelected).toBe(false);
		// the same number for the rows that draw the same
		expect(rowMask(RANGE, null, 3)).toBe(middle);
	});

	test('draws what describes a column inside the block only when the block goes on past it', () => {
		const top = rowMask(RANGE, null, 2);

		expect(cellMark(top, 1, true).range).toBe('in top');
		// after the last column of the block: out of it
		expect(cellMark(top, 3, true).range).toBeUndefined();
	});

	test('draws the preview of a fill on the columns of the selection, out of it', () => {
		const filled = rowMask(RANGE, [5, 7], 6);

		expect(cellMark(filled, 2)).toStrictEqual({
			isPreview: true,
			isSelected: false,
			range: undefined,
		});
		expect(cellMark(filled, 0).isPreview).toBe(false);
		expect(rowMask(RANGE, [5, 7], 8)).toBe(0);
		// of one cell too: the handle of a single cell fills as well
		expect(cellMark(rowMask(ONE, [3, 4], 3), 1).isPreview).toBe(true);
	});

	test('tells the rows a drag of the handle reaches, down or up', () => {
		expect(reachOf(RANGE, 7)).toStrictEqual([5, 7]);
		expect(reachOf(RANGE, 0)).toStrictEqual([0, 1]);
		expect(reachOf(RANGE, 3)).toBeNull();
	});

	test('repeats the rows of the selection: down from its first one, up to its last one', () => {
		expect([5, 6, 7, 8].map((row) => patternRow(RANGE, row))).toStrictEqual(
			[2, 3, 4, 2],
		);
		expect([1, 0].map((row) => patternRow(RANGE, row))).toStrictEqual([
			4, 3,
		]);
	});
});
