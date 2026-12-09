import { clamp } from '../../internal/clamp.ts';

/** A cell: its row by index, its column by its place among the columns. */
export interface GridCell {
	col: number;
	row: number;
}

/**
 * The selected cells: a rectangle from the anchor (the active cell, the one typed in)
 * to the focus (where Shift or a drag took it).
 */
export interface GridSelection {
	anchor: GridCell;
	focus: GridCell;
}

/** The rectangle of a selection. */
export interface GridRange {
	bottom: number;
	left: number;
	right: number;
	top: number;
}

/** The rows a drag of the fill handle reaches: the first and the last. */
export type GridSpan = readonly [first: number, last: number];

const IN_RANGE = 1;
const TOP = 2;
const BOTTOM = 4;
const PREVIEW = 8;
/** The bits the flags take, and those of each column of the mask. */
const FLAG_BITS = 4;
const COLUMN_BITS = 10;
const COLUMN_MASK = (1 << COLUMN_BITS) - 1;

/**
 * Whether two cells are the same one.
 *
 * @param a - a cell, if any
 * @param b - another one, if any
 *
 * @returns whether both are there and are the same
 */
export const isSameCell = (a?: GridCell | null, b?: GridCell | null) =>
	Boolean(a && b) && a?.row === b?.row && a?.col === b?.col;

/**
 * The rectangle of a selection.
 *
 * @param selection - the selection, if any
 *
 * @returns its rectangle, or nothing without one
 */
export const rangeOf = (
	selection: GridSelection | null,
): GridRange | undefined => {
	if (!selection) return;

	const { anchor, focus } = selection;

	return {
		bottom: Math.max(anchor.row, focus.row),
		left: Math.min(anchor.col, focus.col),
		right: Math.max(anchor.col, focus.col),
		top: Math.min(anchor.row, focus.row),
	};
};

/**
 * Whether a range has more than one cell.
 *
 * @param range - the range, if any
 *
 * @returns whether it spans several cells
 */
export const isMultiRange = (range: GridRange | undefined) =>
	range !== undefined &&
	(range.top !== range.bottom || range.left !== range.right);

/**
 * Whether a cell is in a range.
 *
 * @param range - the range, if any
 * @param row - the row of the cell
 * @param col - its column
 *
 * @returns whether the range holds it
 */
export const isInRange = (
	range: GridRange | undefined,
	row: number,
	col: number,
) =>
	range !== undefined &&
	row >= range.top &&
	row <= range.bottom &&
	col >= range.left &&
	col <= range.right;

/**
 * A cell kept inside the grid.
 *
 * @param cell - the cell asked for
 * @param rows - how many rows the grid has
 * @param columns - how many columns
 *
 * @returns the nearest cell of the grid
 */
export const clampCell = (
	{ col, row }: GridCell,
	rows: number,
	columns: number,
): GridCell => ({
	col: clamp(col, 0, columns - 1),
	row: clamp(row, 0, rows - 1),
});

/**
 * What a row draws of the selection and of the preview of a fill, as one number: a
 * row whose number is the same draws the same, so only the rows it changes for are
 * drawn again. Zero: nothing.
 *
 * @param range - the selection, drawn only when it has several cells
 * @param preview - the rows a drag of the fill handle would fill
 * @param row - the row
 *
 * @returns the mask of the row
 */
export const rowMask = (
	range: GridRange | undefined,
	preview: GridSpan | null,
	row: number,
) => {
	if (!range) return 0;

	let flags = 0;

	if (isMultiRange(range) && row >= range.top && row <= range.bottom) {
		flags |= IN_RANGE;

		if (row === range.top) flags |= TOP;
		if (row === range.bottom) flags |= BOTTOM;
	}

	if (preview && row >= preview[0] && row <= preview[1]) flags |= PREVIEW;

	if (!flags) return 0;

	return (
		flags |
		(range.left << FLAG_BITS) |
		(range.right << (FLAG_BITS + COLUMN_BITS))
	);
};

/** What a cell draws of the selection: the block it is in and its edges there, and the preview of a fill. */
export interface GridCellMark {
	/** Whether a drag of the fill handle would fill it. */
	isPreview: boolean;
	/** Whether it is one of the selected cells. */
	isSelected: boolean;
	/** `in` and the edges of the block the cell is at (`top`, `right`, `bottom`, `left`); nothing out of it. */
	range: string | undefined;
}

const NO_MARK: GridCellMark = {
	isPreview: false,
	isSelected: false,
	range: undefined,
};

/**
 * What a cell draws, read from the mask of its row.
 *
 * @param mask - the mask of the row
 * @param col - the column of the cell
 * @param isBetween - the cell is not one of a column but the one after it (what describes it): it is drawn in the block only when the block goes on past it, and is never an edge at its sides
 *
 * @returns what the cell draws
 */
export const cellMark = (
	mask: number,
	col: number,
	isBetween = false,
): GridCellMark => {
	const left = (mask >> FLAG_BITS) & COLUMN_MASK;
	const right = (mask >> (FLAG_BITS + COLUMN_BITS)) & COLUMN_MASK;

	if (mask === 0 || col < left || col > right - (isBetween ? 1 : 0))
		return NO_MARK;

	const isSelected = (mask & IN_RANGE) !== 0;
	const edges = ['in'];

	if (mask & TOP) edges.push('top');
	if (col === right && !isBetween) edges.push('right');
	if (mask & BOTTOM) edges.push('bottom');
	if (col === left && !isBetween) edges.push('left');

	return {
		isPreview: (mask & PREVIEW) !== 0,
		isSelected,
		range: isSelected ? edges.join(' ') : undefined,
	};
};

/**
 * The rows a drag of the fill handle reaches from a range to a row.
 *
 * @param range - the selection the handle belongs to
 * @param to - the row under the pointer
 *
 * @returns the rows to fill, or nothing while the pointer is still on the selection
 */
export const reachOf = (range: GridRange, to: number): GridSpan | null => {
	if (to > range.bottom) return [range.bottom + 1, to];
	if (to < range.top) return [to, range.top - 1];

	return null;
};

/**
 * The row of a range a filled row repeats: down, the pattern starts at its first row;
 * up, it ends at its last one.
 *
 * @param range - the selection that is repeated
 * @param row - the row being filled, out of the range
 *
 * @returns the row of the range it copies
 */
export const patternRow = (range: GridRange, row: number) => {
	const height = range.bottom - range.top + 1;
	const offset =
		row > range.bottom
			? (row - range.bottom - 1) % height
			: height - 1 - ((range.top - 1 - row) % height);

	return range.top + offset;
};
