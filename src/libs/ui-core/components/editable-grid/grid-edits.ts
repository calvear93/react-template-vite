import { type GridRow, toGridRow } from './editable-grid.model.ts';
import { type GridCore } from './editable-grid.store.ts';
import { blockText, isBlock, parseBlock } from './grid-clipboard.model.ts';
import {
	type GridRange,
	type GridSelection,
	patternRow,
	rangeOf,
} from './grid-range.model.ts';

const rowsOf = (top: number, bottom: number, last: number): GridSelection => ({
	anchor: { col: 0, row: top },
	focus: { col: last, row: bottom },
});

/**
 * The changes of several rows of an editable grid: what the selection, the clipboard,
 * the fill handle and the menu do. Each one keeps the grid of before (it can be
 * undone), ends with one notice and gives the focus back to the active cell.
 *
 * @param core - the state of the grid and how a change ends
 *
 * @returns the changes
 */
export const createEdits = (core: GridCore) => {
	const rows = () => core.state().rows;
	const last = () => core.keys().length - 1;

	/** A grid ends with an empty row to type in, while it has room for one. */
	const withEmptyEnd = (next: GridRow[]) => {
		if (
			next.at(-1)?.isEmpty === false &&
			next.length < core.config().maxRows
		)
			next.push(core.blankRow());

		return next;
	};

	/** How many rows the grid still takes before its limit. */
	const room = () => Math.max(0, core.config().maxRows - rows().length);

	/** The rows under one that a fill down reaches: those with data, up to an empty one. */
	const fillTargets = (index: number) => {
		const targets: number[] = [];
		const all = rows();

		for (let row = index + 1; row < all.length && !all[row].isEmpty; row++)
			targets.push(row);

		return targets;
	};

	/**
	 * The cells of some rows, written from left to right; the rows become rows of the
	 * grid (no source) when `isOwn`.
	 */
	const write = (
		next: GridRow[],
		index: number,
		values: (key: string, column: number) => string | undefined,
		[left, right]: readonly [number, number],
		isOwn = false,
	) => {
		const row = next[index];
		const cells = { ...row.cells };
		const keys = core.keys();

		for (let column = left; column <= right; column++) {
			const value = values(keys[column], column);

			if (value !== undefined) cells[keys[column]] = value;
		}

		next[index] = toGridRow(row.id, cells, isOwn ? undefined : row.source);

		return row.id;
	};

	const edits = {
		fillTargets,
		room,
		/**
		 * The cells of a range as a spreadsheet takes them.
		 *
		 * @param range - the rows and the columns
		 *
		 * @returns the text for the clipboard
		 */
		textOf: (range: GridRange) => blockText(rows(), core.keys(), range),
		/**
		 * Empties rows in their place: a row of a source becomes a row of the grid.
		 *
		 * @param top - the first row
		 * @param bottom - the last one
		 */
		clearRows: (top: number, bottom: number) => {
			core.remember();

			const next = [...rows()];
			const ids: number[] = [];

			for (let row = top; row <= bottom; row++) {
				ids.push(next[row].id);
				next[row] = { ...core.blankRow(), id: next[row].id };
			}

			core.apply(next, {
				errors: core.withoutErrors(ids),
				refocus: true,
				tell: true,
			});
		},
		/**
		 * A copy of some rows right under them, selected: rows of the grid (no source, no
		 * mark), so they inherit as the typed ones do. The first ones only when the grid
		 * has no room for all.
		 *
		 * @param top - the first row
		 * @param bottom - the last one
		 */
		duplicateRows: (top: number, bottom: number) => {
			const end = Math.min(bottom, top + room() - 1);

			if (end < top) return;

			core.remember();

			const next = [...rows()];
			const copies = next
				.slice(top, end + 1)
				.map((row) => core.makeRow(row.cells));

			next.splice(end + 1, 0, ...copies);
			core.lookups.retry();
			core.apply(next, {
				refocus: true,
				selection: rowsOf(end + 1, end + copies.length, last()),
				tell: true,
			});
		},
		/**
		 * Fills down (Ctrl+D): over several rows, the first row of the selection in the
		 * others; over one, its cells in the rows with data under it, up to an empty one.
		 */
		fillDown: () => {
			const range = rangeOf(core.state().selection);

			if (!range) return;

			const targets =
				range.bottom > range.top
					? Array.from(
							{ length: range.bottom - range.top },
							(_, index) => range.top + 1 + index,
						)
					: fillTargets(range.top);

			if (targets.length === 0) return;

			core.remember();

			const next = [...rows()];
			const from = next[range.top].cells;
			const ids = targets.map((row) =>
				write(next, row, (key) => from[key], [range.left, range.right]),
			);

			core.lookups.retry();
			core.apply(next, {
				errors: core.withoutErrors(ids),
				refocus: true,
				tell: true,
			});
		},
		/**
		 * Repeats the rows of a range (their cells from left to right, their pattern, no
		 * series) over other rows, and selects them all.
		 *
		 * @param range - the selection that is repeated
		 * @param first - the first row to fill
		 * @param end - the last one
		 */
		fillPattern: (range: GridRange, first: number, end: number) => {
			core.remember();

			const all = rows();
			const next = [...all];
			const ids: number[] = [];

			for (let row = first; row <= end; row++) {
				const from = all[patternRow(range, row)].cells;

				ids.push(
					write(
						next,
						row,
						(key) => from[key],
						[range.left, range.right],
						true,
					),
				);
			}

			core.lookups.retry();
			core.apply(withEmptyEnd(next), {
				errors: core.withoutErrors(ids),
				refocus: true,
				tell: true,
				selection: {
					anchor: {
						col: range.left,
						row: Math.min(first, range.top),
					},
					focus: {
						col: range.right,
						row: Math.max(end, range.bottom),
					},
				},
			});
		},
		/**
		 * Empty rows at a place (the ones from there go down), selected; as many as the
		 * grid has room for.
		 *
		 * @param index - where they go
		 * @param count - how many are asked for
		 */
		insertRows: (index: number, count: number) => {
			const added = Math.min(count, room());

			if (added <= 0) return;

			core.remember();

			const next = [...rows()];

			next.splice(
				index,
				0,
				...Array.from({ length: added }, core.blankRow),
			);
			core.apply(next, {
				refocus: true,
				selection: rowsOf(index, index + added - 1, last()),
				tell: true,
			});
		},
		/**
		 * Fills the grid with a block copied from a spreadsheet, from a cell: column by
		 * column in their order, adding the rows it needs up to the limit. A block as wide
		 * as the grid is whole rows (one copied here, or the same columns of a
		 * spreadsheet): it goes from the first column of the row, whatever the cell. What
		 * was pasted is the selection.
		 *
		 * @param text - what the clipboard holds
		 * @param index - the row of the cell
		 * @param column - its column
		 */
		pasteBlock: (text: string, index: number, column: number) => {
			const block = parseBlock(
				text,
				Math.max(0, core.config().maxRows - index),
			);

			// from the last row the grid may have on, nothing of the block fits: no change
			if (block.rows.length === 0) return;

			core.remember();

			const columns = core.columns();
			// whole rows fit one way only: from the cell they would lose their last columns
			const start = block.width === columns.length ? 0 : column;
			const next = [...rows()];
			const ids: number[] = [];

			while (next.length < index + block.rows.length)
				next.push(core.blankRow());

			// a block over rows of a source makes them rows of the grid: they inherit, and
			// their marks point to the grid row
			for (const [offset, cells] of block.rows.entries())
				ids.push(
					write(
						next,
						index + offset,
						(_, at) => {
							const value = cells[at - start];
							const transform = columns[at].transform;

							if (value === undefined) return;

							return transform ? transform(value) : value;
						},
						[start, Math.min(last(), start + cells.length - 1)],
						true,
					),
				);

			core.lookups.retry();
			core.apply(withEmptyEnd(next), {
				errors: core.withoutErrors(ids),
				refocus: true,
				tell: true,
				selection: {
					anchor: { col: start, row: index },
					focus: {
						col: Math.min(last(), start + block.width - 1),
						row: index + block.rows.length - 1,
					},
				},
			});
		},
		/**
		 * A text into the selection: a block from its corner, a single value in each of
		 * its cells.
		 *
		 * @param text - what the clipboard holds
		 */
		putText: (text: string) => {
			const range = rangeOf(core.state().selection);

			if (!range) return;

			if (isBlock(text)) edits.pasteBlock(text, range.top, range.left);
			else edits.setCells(range, text.trim());
		},
		/**
		 * What a range has: how many of its rows hold data, and whether any of its cells
		 * holds a value.
		 *
		 * @param range - the range
		 *
		 * @returns the count of rows with data and whether a cell has a value
		 */
		rangeInfo: ({ bottom, left, right, top }: GridRange) => {
			const all = rows();
			const keys = core.keys().slice(left, right + 1);
			let filledRows = 0;
			let hasValue = false;

			for (let row = top; row <= bottom; row++) {
				if (!all[row]) continue;
				if (!all[row].isEmpty) filledRows++;
				if (keys.some((key) => all[row].cells[key])) hasValue = true;
			}

			return { filledRows, hasValue };
		},
		/**
		 * Removes rows; the grid never ends up without one.
		 *
		 * @param top - the first row
		 * @param bottom - the last one
		 */
		removeRows: (top: number, bottom: number) => {
			core.remember();

			const next = [...rows()];
			const removed = next.splice(top, bottom - top + 1);
			const col = core.state().selection?.anchor.col ?? 0;

			if (next.length === 0) next.push(core.blankRow());

			core.apply(next, {
				errors: core.withoutErrors(removed.map((row) => row.id)),
				refocus: true,
				tell: true,
				selection: {
					anchor: { col, row: top },
					focus: { col, row: top },
				},
			});
		},
		/**
		 * A value (in the form of each column, as if typed) in every cell of a range; the
		 * selection stays.
		 *
		 * @param range - the cells
		 * @param value - the value; empty to clear them
		 */
		setCells: (range: GridRange, value: string) => {
			core.remember();

			const columns = core.columns();
			const next = [...rows()];
			const ids: number[] = [];

			for (let row = range.top; row <= range.bottom; row++) {
				if (!next[row]) continue;

				ids.push(
					write(
						next,
						row,
						(_, column) => {
							const transform = columns[column].transform;

							return transform && value
								? transform(value)
								: value;
						},
						[range.left, range.right],
					),
				);
			}

			core.lookups.retry();
			core.apply(withEmptyEnd(next), {
				errors: core.withoutErrors(ids),
				refocus: true,
				tell: true,
			});
		},
	};

	return edits;
};
