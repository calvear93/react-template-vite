import {
	LIST_DEFAULT,
	LIST_OVERSCAN,
	LIST_STEP,
	type ListWindow,
} from '../../internal/listbox/list-window.model.ts';

/** The height of a row with a description before one is measured. */
export const TREE_TALL_ROW_HEIGHT = 44;

/** The two heights a row of a tree has: with its label alone, and with a description under it. */
export interface RowHeights {
	plain: number;
	tall: number;
}

/**
 * How many of the rows before each one are tall (they have a description): what
 * gives the place of any row in the page without adding up every row before it.
 *
 * @example
 * ```ts
 * tallsBefore([false, true, false]); // [0, 0, 1, 1]
 * ```
 *
 * @param tall - whether each row is tall, in order
 *
 * @returns for each row, and for the end of the tree, the tall rows before it
 */
export const tallsBefore = (tall: readonly boolean[]) => {
	const before = [0];
	let count = 0;

	for (const isTall of tall) before.push((count += isTall ? 1 : 0));

	return before;
};

/**
 * Where a row starts, from the top of the tree.
 *
 * @param at - the place of the row; the number of rows gives the height of the tree
 * @param talls - the tall rows before each one (`tallsBefore`)
 * @param heights - the height of a row, and of a tall one
 *
 * @returns its offset, in px
 */
export const rowOffset = (
	at: number,
	talls: readonly number[],
	heights: RowHeights,
) => at * heights.plain + (talls[at] ?? 0) * (heights.tall - heights.plain);

/** The row a point of the tree is on: the last one that starts at or before it. */
const rowAt = (top: number, talls: readonly number[], heights: RowHeights) => {
	let low = 0;
	let high = talls.length - 1;

	while (low < high) {
		const middle = Math.ceil((low + high) / 2);

		if (rowOffset(middle, talls, heights) <= top) low = middle;
		else high = middle - 1;
	}

	return low;
};

/**
 * The rows of a long tree to draw for a scroll: the ones in sight and a few around
 * them, moved by steps so a scroll of one row draws nothing. A tree with no size
 * yet (its popup not shown) draws its first rows.
 *
 * @param metrics - the tall rows before each one, the heights, the scroll and the height in sight
 *
 * @returns the window
 */
export const treeWindowOf = ({
	heights,
	scrollTop,
	talls,
	viewport,
}: {
	heights: RowHeights;
	/** How far the top of the tree is above the top of what scrolls it; negative while it is below. */
	scrollTop: number;
	talls: readonly number[];
	viewport: number;
}): ListWindow => {
	const count = talls.length - 1;

	if (viewport <= 0 || heights.plain <= 0)
		return { end: Math.min(count, LIST_DEFAULT), start: 0 };

	const first = rowAt(scrollTop, talls, heights);
	const last = rowAt(scrollTop + viewport, talls, heights) + 1;
	const start = Math.floor((first - LIST_OVERSCAN) / LIST_STEP) * LIST_STEP;
	const end = Math.ceil((last + LIST_OVERSCAN) / LIST_STEP) * LIST_STEP;

	return {
		end: Math.min(count, Math.max(end, 0)),
		start: Math.max(0, Math.min(start, count - 1)),
	};
};

/** A part of a tree as drawn: a row, or the room (in px) of the rows that are not in the page. */
export type TreePiece =
	{ gap: number; row?: undefined } | { row: number; gap?: undefined };

/**
 * What a long tree draws, in order: the rows of its window, the rows kept in the
 * page out of it (the one with the focus, the one the focus goes to) and the room
 * of the rows between them.
 *
 * @param window - the rows in sight
 * @param pinned - the rows that stay in the page wherever the scroll is
 * @param talls - the tall rows before each one (`tallsBefore`)
 * @param heights - the height of a row, and of a tall one
 *
 * @returns the pieces to draw
 */
export const treeLayoutOf = (
	window: ListWindow,
	pinned: readonly (number | undefined)[],
	talls: readonly number[],
	heights: RowHeights,
): TreePiece[] => {
	const count = talls.length - 1;
	const outside = pinned
		.filter(
			(at): at is number =>
				at !== undefined &&
				at >= 0 &&
				at < count &&
				(at < window.start || at >= window.end),
		)
		.sort((one, other) => one - other);
	const pieces: TreePiece[] = [];
	let next = 0;

	const draw = (from: number, to: number) => {
		if (from > next)
			pieces.push({
				gap:
					rowOffset(from, talls, heights) -
					rowOffset(next, talls, heights),
			});

		for (let at = Math.max(from, next); at < to; at += 1)
			pieces.push({ row: at });

		next = Math.max(next, to);
	};

	for (const at of outside) if (at < window.start) draw(at, at + 1);

	draw(window.start, window.end);

	for (const at of outside) if (at >= window.end) draw(at, at + 1);

	draw(count, count);

	return pieces;
};
