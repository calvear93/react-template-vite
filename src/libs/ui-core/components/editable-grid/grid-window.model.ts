/** Up to this many rows a grid is drawn whole: every row is in the page (find-in-page reaches it). */
export const WINDOW_THRESHOLD = 100;

/** The rows drawn before and after the ones in sight: a scroll shows rows, not a gap. */
export const WINDOW_OVERSCAN = 8;

/** The window moves by this many rows at a time, not at every row scrolled. */
export const WINDOW_STEP = 8;

/** The rows drawn while the grid has no size yet (not laid out, hidden): the first ones. */
export const WINDOW_DEFAULT = 60;

/** The height of a row before one is measured: 2.5rem and its line. */
export const ROW_HEIGHT = 41;

/** The rows drawn: from `start` to `end`, not included. */
export interface GridWindow {
	end: number;
	start: number;
}

/** A run of rows drawn, or the room of the ones that are not (`gap`: how many). */
export type GridSegment =
	| { end: number; start: number; gap?: undefined }
	| { gap: number; start: number; end?: undefined };

/**
 * The rows to draw for a scroll: the ones in sight and a few around them, moved by
 * steps so a scroll of one row draws nothing. A grid of up to `WINDOW_THRESHOLD`
 * rows is drawn whole, and one that has no size yet draws its first rows.
 *
 * @param metrics - how many rows, the scroll, the height in sight and that of a row
 *
 * @returns the window
 */
export const windowOf = ({
	count,
	rowHeight,
	scrollTop,
	viewport,
}: {
	count: number;
	rowHeight: number;
	scrollTop: number;
	viewport: number;
}): GridWindow => {
	if (count <= WINDOW_THRESHOLD) return { end: count, start: 0 };

	if (viewport <= 0 || rowHeight <= 0)
		return { end: Math.min(count, WINDOW_DEFAULT), start: 0 };

	const first = Math.floor(scrollTop / rowHeight);
	const last = Math.ceil((scrollTop + viewport) / rowHeight);
	const start =
		Math.floor((first - WINDOW_OVERSCAN) / WINDOW_STEP) * WINDOW_STEP;
	const end = Math.ceil((last + WINDOW_OVERSCAN) / WINDOW_STEP) * WINDOW_STEP;

	return {
		end: Math.min(count, Math.max(end, 0)),
		// a scroll past the end (rows were removed) still draws the last ones
		start: Math.max(0, Math.min(start, count - 1)),
	};
};

/**
 * What the body of the grid draws, in order: the rows of the window, the rows kept
 * in the page out of it (the one with the focus and its neighbours: Tab reaches the
 * next one) and the room of the rows between them.
 *
 * @param window - the rows in sight
 * @param count - how many rows the grid has
 * @param pinned - the rows that stay in the page wherever the scroll is
 *
 * @returns the runs of rows and the gaps between them
 */
export const segmentsOf = (
	{ end, start }: GridWindow,
	count: number,
	pinned: readonly (number | undefined)[],
): GridSegment[] => {
	const runs: [number, number][] = [[start, end]];

	for (const row of pinned) {
		if (row === undefined || row < 0 || row >= count) continue;

		runs.push([Math.max(0, row - 1), Math.min(count, row + 2)]);
	}

	runs.sort((a, b) => a[0] - b[0]);

	const segments: GridSegment[] = [];
	let at = 0;

	for (const [from, to] of runs) {
		const first = Math.max(from, at);

		if (to <= first) continue;
		if (first > at) segments.push({ gap: first - at, start: at });

		segments.push({ end: to, start: first });
		at = to;
	}

	if (at < count) segments.push({ gap: count - at, start: at });

	return segments;
};
