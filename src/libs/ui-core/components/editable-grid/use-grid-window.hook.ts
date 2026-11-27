import {
	type RefObject,
	useEffect,
	useState,
	useSyncExternalStore,
} from 'react';
import { flushSync } from 'react-dom';
import { type GridStore } from './editable-grid.store.ts';
import { ROW_HEIGHT, segmentsOf, windowOf } from './grid-window.model.ts';

/** What was measured of the grid: its sizes, and the scroll its window was worked out for. */
export interface GridMetrics {
	headHeight: number;
	rowHeight: number;
	scrollTop: number;
	viewport: number;
	width: number;
}

const INITIAL: GridMetrics = {
	headHeight: 0,
	rowHeight: ROW_HEIGHT,
	scrollTop: 0,
	viewport: 0,
	width: 0,
};

/** The sizes of the grid as they are now. */
const read = (frame: HTMLElement): GridMetrics => {
	const row = frame
		.querySelector('tr[data-index]')
		?.getBoundingClientRect().height;
	const headHeight =
		frame.querySelector('thead')?.getBoundingClientRect().height ?? 0;

	return {
		headHeight,
		rowHeight: row && row > 0 ? row : ROW_HEIGHT,
		scrollTop: frame.scrollTop,
		viewport: Math.max(0, frame.clientHeight - headHeight),
		width: frame.clientWidth,
	};
};

/** What was measured before, unless a size changed or the scroll reached rows that are not drawn. */
const merge =
	(next: GridMetrics, count: number) =>
	(current: GridMetrics): GridMetrics => {
		const before = windowOf({ ...current, count });
		const after = windowOf({ ...next, count });
		const isSame =
			current.headHeight === next.headHeight &&
			current.rowHeight === next.rowHeight &&
			current.viewport === next.viewport &&
			current.width === next.width &&
			before.start === after.start &&
			before.end === after.end;

		return isSame ? current : next;
	};

/**
 * The rows of the grid that are in the page: the ones in sight and a few around
 * them, plus the rows of the selection's ends wherever they are (the cell with the
 * focus is never taken away). It measures a row, the head and the height in sight,
 * and follows the scroll: the page is drawn again only when the scroll reaches rows
 * that are not there, within the same frame.
 *
 * @param store - the state of the grid
 * @param frame - the element that scrolls
 *
 * @returns what to draw (rows and gaps), the sizes measured and the scroll handler of the frame
 */
export const useGridWindow = (
	store: GridStore,
	frame: RefObject<HTMLElement | null>,
) => {
	const count = useSyncExternalStore(store.subscribe, store.count);
	const pinned = useSyncExternalStore(store.subscribe, store.pinned);
	const [metrics, setMetrics] = useState(INITIAL);

	useEffect(() => {
		const node = frame.current;

		if (!node || typeof ResizeObserver === 'undefined') return;

		// it tells once when it starts: the first measure, before the first paint
		const observer = new ResizeObserver(() => {
			setMetrics(merge(read(node), store.count()));
		});
		const head = node.querySelector('thead');

		observer.observe(node);

		// the head grows with the size of the text the person chose, and the rows with it
		if (head) observer.observe(head);

		return () => {
			observer.disconnect();
		};
	}, [frame, store]);

	const [anchor, focus] = pinned
		.split(':')
		.map((row) => (row === '' ? undefined : Number(row)));

	return {
		count,
		metrics,
		segments: segmentsOf(windowOf({ ...metrics, count }), count, [
			anchor,
			focus,
		]),
		/** The scroll of the frame: the rows it reaches are drawn before the frame is painted. */
		handleScroll: () => {
			const node = frame.current;

			if (!node) return;

			// the sizes are the ones measured: a scroll only reads where it is
			flushSync(() => {
				setMetrics((current) =>
					merge(
						{ ...current, scrollTop: node.scrollTop },
						store.count(),
					)(current),
				);
			});
		},
	};
};
