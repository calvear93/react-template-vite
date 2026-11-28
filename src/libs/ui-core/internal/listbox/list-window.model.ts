/** Up to this many options a list is drawn whole: every option is in the page, as it always was. */
export const LIST_WINDOW_THRESHOLD = 100;

/** The rows drawn before and after the ones in sight: a scroll shows rows, not a gap. */
export const LIST_OVERSCAN = 8;

/** The window moves by this many rows at a time, not at every row scrolled. */
export const LIST_STEP = 8;

/** The rows drawn while the list has no size yet (its popup not shown): the first ones. */
export const LIST_DEFAULT = 40;

/** The height of a row before one is measured: an option of a picker. */
export const LIST_ROW_HEIGHT = 36;

/**
 * A row of a long list as it is drawn: the heading of a group, or an option. An
 * option knows its place among the options shown and its place in its set (its
 * group, or the options outside any), what `aria-posinset` and `aria-setsize` say
 * once not every option is in the page.
 */
export interface ListRow {
	/** The group it is in, by the number its list gives it; none outside a group. */
	group?: number;
	/** The heading of its group. */
	heading?: boolean;
	/** The place of the option among the options shown; none for a heading. */
	index?: number;
	/** Its place in its set, from 1. */
	position?: number;
	/** How many options its set has. */
	size?: number;
}

/** A run of the list: options outside a group, or a group with its heading (when it has one). */
export interface ListBlockSource {
	count: number;
	/** The number of the group; none for options outside any. */
	group?: number;
	/** The group shows a heading above its options. */
	heading?: boolean;
}

/**
 * The rows of a long list, in order: the heading of each group that has one and
 * its options; the options outside a group count as one set.
 *
 * @example
 * ```ts
 * listRows([{ count: 2 }, { count: 3, group: 1, heading: true }]);
 * // 6 rows: 2 options, a heading, 3 options
 * ```
 *
 * @param blocks - the runs of the list, in order
 *
 * @returns its rows
 */
export const listRows = (blocks: readonly ListBlockSource[]): ListRow[] => {
	const outside = blocks
		.filter((block) => block.group === undefined)
		.reduce((sum, block) => sum + block.count, 0);
	const rows: ListRow[] = [];
	let index = 0;
	let looseAt = 0;

	for (const { count, group, heading } of blocks) {
		if (group !== undefined && heading) rows.push({ group, heading: true });

		for (let at = 0; at < count; at += 1)
			rows.push(
				group === undefined
					? { index: index++, position: ++looseAt, size: outside }
					: { group, index: index++, position: at + 1, size: count },
			);
	}

	return rows;
};

/** The rows drawn: from `start` to `end`, not included. */
export interface ListWindow {
	end: number;
	start: number;
}

/**
 * The rows to draw for a scroll: the ones in sight and a few around them, moved by
 * steps so a scroll of one row draws nothing. One that has no size yet draws its
 * first rows.
 *
 * @param metrics - how many rows, the scroll, the height in sight and that of a row
 *
 * @returns the window
 */
export const listWindowOf = ({
	count,
	rowHeight,
	scrollTop,
	viewport,
}: {
	count: number;
	rowHeight: number;
	scrollTop: number;
	viewport: number;
}): ListWindow => {
	if (viewport <= 0 || rowHeight <= 0)
		return { end: Math.min(count, LIST_DEFAULT), start: 0 };

	const first = Math.floor(scrollTop / rowHeight);
	const last = Math.ceil((scrollTop + viewport) / rowHeight);
	const start = Math.floor((first - LIST_OVERSCAN) / LIST_STEP) * LIST_STEP;
	const end = Math.ceil((last + LIST_OVERSCAN) / LIST_STEP) * LIST_STEP;

	return {
		end: Math.min(count, Math.max(end, 0)),
		// a scroll past the end (the list got shorter) still draws its last rows
		start: Math.max(0, Math.min(start, count - 1)),
	};
};

/** A part of the list as drawn: a row, or the room of the rows that are not in the page. */
export type ListPiece =
	{ gap: number; row?: undefined } | { row: number; gap?: undefined };

/** What the list draws at its top level: pieces, or a group and the pieces in it. */
export type ListBlock = ListPiece | { group: number; pieces: ListPiece[] };

/**
 * The rows of a long list in the page: those of its window, those pinned, and the
 * heading of the group of each of them (a group is always named).
 *
 * @param rows - every row of the list
 * @param window - the rows in sight
 * @param pinned - the rows that stay in the page wherever the scroll is
 *
 * @returns the places of the rows drawn
 */
const drawnRows = (
	rows: readonly ListRow[],
	window: ListWindow,
	pinned: readonly (number | undefined)[],
) => {
	const headingOf = new Map<number, number>();

	for (const [at, row] of rows.entries())
		if (row.heading && row.group !== undefined)
			headingOf.set(row.group, at);

	const drawn = new Set<number>();
	const keep = (at: number | undefined) => {
		const row = at === undefined ? undefined : rows[at];

		if (at === undefined || !row) return;

		drawn.add(at);

		const heading =
			row.group === undefined ? undefined : headingOf.get(row.group);

		if (heading !== undefined) drawn.add(heading);
	};

	for (let at = window.start; at < window.end; at += 1) drawn.add(at);

	keep(window.start);

	for (const at of pinned) keep(at);

	return drawn;
};

/**
 * What a long list draws, in order: the rows of its window, the rows kept in the
 * page out of it (the option the keys are on, the heading of each group a drawn
 * option is in, so a group is always named) and the room of the rows between
 * them, inside the group they belong to.
 *
 * @param rows - every row of the list
 * @param window - the rows in sight
 * @param pinned - the rows that stay in the page wherever the scroll is (options)
 *
 * @returns the blocks to draw
 */
export const listLayoutOf = (
	rows: readonly ListRow[],
	window: ListWindow,
	pinned: readonly (number | undefined)[],
): ListBlock[] => {
	const drawn = drawnRows(rows, window, pinned);
	const blocks: ListBlock[] = [];
	// the group whose rows are being drawn, and the room of the rows not drawn and where it goes
	let open: { group: number; pieces: ListPiece[] } | undefined;
	let gap = 0;
	let gapIn: typeof open;

	const flush = () => {
		if (gap > 0) (gapIn ? gapIn.pieces : blocks).push({ gap });

		gap = 0;
	};

	const skip = (row: ListRow) => {
		const container =
			row.group !== undefined && open?.group === row.group
				? open
				: undefined;

		if (container !== gapIn) flush();

		open = container;
		gapIn = container;
		gap += 1;
	};

	const draw = (row: ListRow, at: number) => {
		flush();
		gapIn = undefined;

		if (row.group === undefined) {
			open = undefined;
			blocks.push({ row: at });
		} else if (open?.group === row.group) open.pieces.push({ row: at });
		else {
			open = { group: row.group, pieces: [{ row: at }] };
			blocks.push(open);
		}
	};

	for (const [at, row] of rows.entries()) {
		if (drawn.has(at)) draw(row, at);
		else skip(row);
	}

	flush();

	return blocks;
};
