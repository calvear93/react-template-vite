import {
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react';
import { type GridStore } from './editable-grid.store.ts';
import { createAutoScroll } from './grid-autoscroll.ts';
import { type GridRange, reachOf } from './grid-range.model.ts';
import { type GridMetrics } from './use-grid-window.hook.ts';
import styles from './EditableGrid.module.css';

/** Half the side of the handle: it sits on the corner of the selection. */
const HALF = 4;

const rowOf = (node: EventTarget | null) =>
	node instanceof Element
		? node.closest<HTMLElement>('tr[data-index]')
		: null;

/** The row of the grid at a point of the page, if any. */
const rowAt = (
	frame: HTMLElement,
	x: number,
	y: number,
	target: EventTarget | null,
) => {
	// the handle holds the pointer: the row is the one under it, not its target
	const row =
		rowOf(
			typeof document.elementFromPoint === 'function'
				? document.elementFromPoint(x, y)
				: null,
		) ?? rowOf(target);

	return row && frame.contains(row) ? Number(row.dataset.index) : undefined;
};

/**
 * The fill handle: the square at the corner of the selection. Dragged down or up it
 * repeats the selected rows over the ones it reaches (drawn dashed meanwhile, the
 * grid scrolling when the pointer nears its edge); a double click fills down to the
 * last row with data that follows. It is placed from the rows and their height, not
 * from the cell at the corner, which may not be in the page.
 *
 * @returns fill handle
 */
export const EditableGridHandle = ({
	frame,
	metrics,
	store,
	title,
}: EditableGridHandleProps) => {
	const handle = useRef<HTMLSpanElement>(null);
	const [filling, setFilling] = useState<GridRange | null>(null);
	const corner = useSyncExternalStore(store.subscribe, store.corner);

	useLayoutEffect(() => {
		const node = handle.current;
		const box = frame.current;

		if (!node || !box) return;

		const [bottom, right] = corner.split(':').map(Number);
		const head =
			corner === ''
				? undefined
				: box.querySelectorAll('thead th[data-column]').item(right);
		const frameBox = box.getBoundingClientRect();
		const headBox = head?.getBoundingClientRect();
		// without a selection, or not laid out: no handle
		const isShown =
			headBox !== undefined && headBox.width > 0 && frameBox.width > 0;

		node.hidden = !isShown;

		if (!isShown) return;

		node.style.left = `${headBox.right - frameBox.left + box.scrollLeft - HALF}px`;
		node.style.top = `${metrics.headHeight + (bottom + 1) * metrics.rowHeight - HALF}px`;
	}, [corner, frame, metrics]);

	useEffect(() => {
		const box = frame.current;

		if (!filling || !box) return;

		let to: number | undefined;

		const reach = (x: number, y: number, target: EventTarget | null) => {
			const row = rowAt(box, x, y, target);

			if (row === undefined) return;

			to = row;
			store.setPreview(reachOf(filling, row));
		};

		const scroller = createAutoScroll(box, {
			inset: () => box.querySelector('thead')?.offsetHeight ?? 0,
			onStep: (x, y) => {
				reach(x, y, null);
			},
		});

		const handleMove = (event: PointerEvent) => {
			reach(event.clientX, event.clientY, event.target);
			scroller.update(event.clientX, event.clientY);
		};

		const handleEnd = (event: PointerEvent) => {
			const span =
				event.type === 'pointerup' && to !== undefined
					? reachOf(filling, to)
					: null;

			setFilling(null);
			store.setPreview(null);

			if (span) store.fillPattern(filling, span[0], span[1]);
		};

		document.addEventListener('pointermove', handleMove);
		document.addEventListener('pointerup', handleEnd);
		document.addEventListener('pointercancel', handleEnd);

		return () => {
			scroller.stop();
			document.removeEventListener('pointermove', handleMove);
			document.removeEventListener('pointerup', handleEnd);
			document.removeEventListener('pointercancel', handleEnd);
		};
	}, [filling, frame, store]);

	return (
		<span
			aria-hidden
			className={styles.handle}
			hidden
			onDoubleClick={(event) => {
				const range = store.range();
				const targets = range ? store.fillTargets(range.bottom) : [];
				const last = targets.at(-1);

				event.preventDefault();

				// down to the last row with data that follows the selection
				if (range && last !== undefined)
					store.fillPattern(range, targets[0], last);
			}}
			onPointerDown={(event) => {
				const range = store.range();

				if (event.button !== 0 || !range) return;

				event.preventDefault();
				event.stopPropagation();
				setFilling(range);
			}}
			ref={handle}
			title={title}
		/>
	);
};

interface EditableGridHandleProps {
	/** The element that scrolls: the handle is placed in it. */
	frame: RefObject<HTMLElement | null>;
	/** The sizes measured of the grid. */
	metrics: GridMetrics;
	store: GridStore;
	/** What the handle does, said on hover. */
	title: string;
}
