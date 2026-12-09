/** The grid of a FilterBar as it is laid out: its columns, their width and the gap between them. */
interface Grid {
	/** The width of one column, in px. */
	column: number;
	/** How many columns the grid has. */
	columns: number;
	/** The gap between two columns, in px. */
	gap: number;
}

/**
 * How many columns the last row of fields takes: those up to `end`, where its last
 * field ends (px from the start of the grid), within the grid.
 *
 * @param grid - the grid and where its last field ends
 *
 * @returns the columns taken, 0 to `columns`
 */
export const usedColumns = ({
	column,
	columns,
	end,
	gap,
}: Grid & { end: number }) => {
	if (column <= 0 || end <= 0) return 0;

	return Math.min(
		columns,
		Math.max(0, Math.round((end + gap) / (column + gap))),
	);
};

/**
 * Where the end of a FilterBar goes (its `grid-column`): the rest of the last row
 * of fields when what it holds (`needed` px) fits in the columns left free there,
 * else a row of its own. With one column, or no field, it is a row of its own.
 *
 * @param space - the grid, the columns the last row takes and the width needed
 *
 * @returns the value of `grid-column`
 */
export const endSlotColumn = ({
	column,
	columns,
	gap,
	needed,
	used,
}: Grid & { needed: number; used: number }) => {
	const free = columns - used;

	if (
		columns > 1 &&
		used > 0 &&
		free > 0 &&
		needed <= free * column + (free - 1) * gap
	)
		return `${used + 1} / -1`;

	return '1 / -1';
};
