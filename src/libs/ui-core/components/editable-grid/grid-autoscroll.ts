/** How near an edge of the grid the pointer scrolls it, in px. */
const EDGE = 36;

/** The most a frame scrolls, in px: the pointer at the very edge, or past it. */
const SPEED = 28;

/**
 * Scrolls a grid while something is dragged near its top or its bottom edge (a
 * selection, the fill handle): the rows out of sight come to the pointer. One step per
 * frame, and after each the drag is told where the pointer is now: the rows moved
 * under it.
 *
 * @param frame - the element that scrolls
 * @param options - the height of what stays at its top (the head), and what a step tells
 *
 * @returns `update` with each move of the pointer, `stop` when the drag ends
 */
export const createAutoScroll = (
	frame: HTMLElement,
	{
		inset,
		onStep,
	}: { inset: () => number; onStep: (x: number, y: number) => void },
) => {
	let request = 0;
	let point: { x: number; y: number } | undefined;

	const step = () => {
		request = 0;

		const box = frame.getBoundingClientRect();
		const top = box.top + inset();

		// nothing to scroll: not laid out, or every row is in sight
		if (
			!point ||
			box.height <= 0 ||
			frame.scrollHeight <= frame.clientHeight
		)
			return;

		const before = Math.min(1, Math.max(0, (top + EDGE - point.y) / EDGE));
		const after = Math.min(
			1,
			Math.max(0, (point.y - (box.bottom - EDGE)) / EDGE),
		);
		const move = Math.round((after - before) * SPEED);

		if (move === 0) return;

		const from = frame.scrollTop;

		frame.scrollTop = from + move;

		if (frame.scrollTop === from) return;

		// the pointer may be out of the grid: the row at its edge is the one it reaches
		onStep(point.x, Math.min(Math.max(point.y, top + 1), box.bottom - 2));
		request = requestAnimationFrame(step);
	};

	return {
		stop: () => {
			point = undefined;
			cancelAnimationFrame(request);
			request = 0;
		},
		update: (x: number, y: number) => {
			point = { x, y };

			if (!request) request = requestAnimationFrame(step);
		},
	};
};
