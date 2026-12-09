import { type RefObject, useLayoutEffect, useState } from 'react';
import {
	LIST_ROW_HEIGHT,
	LIST_WINDOW_THRESHOLD,
} from '../../internal/listbox/list-window.model.ts';
import {
	type RowHeights,
	tallsBefore,
	TREE_TALL_ROW_HEIGHT,
	treeLayoutOf,
	type TreePiece,
	treeWindowOf,
} from './tree-window.model.ts';

/** What was measured of a long tree: its two heights of row, its scroll and the height in sight. */
interface TreeMetrics extends RowHeights {
	scrollTop: number;
	viewport: number;
}

const INITIAL: TreeMetrics = {
	plain: LIST_ROW_HEIGHT,
	scrollTop: 0,
	tall: TREE_TALL_ROW_HEIGHT,
	viewport: 0,
};

const NO_ROWS: readonly boolean[] = [];

/** A row with its label alone, and one with a description under it. */
const PLAIN_ROW = '[role="treeitem"]:not([aria-describedby])';
const TALL_ROW = '[role="treeitem"][aria-describedby]';

/** The element that scrolls the tree: itself, or the nearest box around it that does; none when the page does. */
const scrollerOf = (node: HTMLElement) => {
	for (
		let element: HTMLElement | null = node;
		element;
		element = element.parentElement
	) {
		const { overflowY } = getComputedStyle(element);

		if (overflowY === 'auto' || overflowY === 'scroll') return element;
	}
};

/** How far the top of the tree is above the top of what scrolls it, and the height in sight there. */
const sightOf = (node: HTMLElement, scroller: HTMLElement | undefined) => {
	const { top } = node.getBoundingClientRect();

	if (!scroller) return { scrollTop: -top, viewport: window.innerHeight };

	return {
		viewport: scroller.clientHeight,
		scrollTop:
			scroller === node
				? node.scrollTop
				: scroller.getBoundingClientRect().top +
					scroller.clientTop -
					top,
	};
};

/** The height of the first row of a kind in the page; none while there is none, or it has no size. */
const heightOf = (node: HTMLElement, selector: string) => {
	const height = node.querySelector(selector)?.getBoundingClientRect().height;

	return height !== undefined && height > 0 ? height : undefined;
};

/**
 * What a tree draws: every row of a short one; of a long one, the rows in sight,
 * a few around them and the pinned ones, with the room of the rest. It measures a
 * row of each height and the height in sight, and follows the scroll and the size
 * of whatever scrolls the tree (a box around it, or the page), once a frame; the
 * tree is drawn again only when the scroll reaches rows that are not there.
 *
 * @param list - the element of the tree
 * @param tall - whether each row is tall (it has a description), in order
 * @param pinned - the rows that stay in the page wherever the scroll is
 *
 * @returns the pieces to draw: rows, and the room of those left out
 */
export const useTreeWindow = (
	list: RefObject<HTMLElement | null>,
	tall: readonly boolean[],
	pinned: readonly (number | undefined)[],
): TreePiece[] => {
	const [metrics, setMetrics] = useState(INITIAL);
	const isLong = tall.length > LIST_WINDOW_THRESHOLD;
	const talls = tallsBefore(isLong ? tall : NO_ROWS);

	useLayoutEffect(() => {
		const node = list.current;

		if (!isLong || !node) return;

		const scroller = scrollerOf(node);
		const target = scroller ?? window;
		let frame = 0;

		const read = () => {
			frame = 0;

			// drawn again only when the rows in the page, or their heights, are other ones
			setMetrics((current) => {
				const next: TreeMetrics = {
					...sightOf(node, scroller),
					plain: heightOf(node, PLAIN_ROW) ?? current.plain,
					tall: heightOf(node, TALL_ROW) ?? current.tall,
				};
				const before = treeWindowOf({
					...current,
					heights: current,
					talls,
				});
				const after = treeWindowOf({ ...next, heights: next, talls });

				return before.start === after.start &&
					before.end === after.end &&
					current.plain === next.plain &&
					current.tall === next.tall
					? current
					: next;
			});
		};

		const follow = () => {
			frame ||= requestAnimationFrame(read);
		};

		// a popup gives its size to what scrolls the tree after the tree is there
		const sized =
			typeof ResizeObserver === 'function'
				? new ResizeObserver(follow)
				: undefined;

		read();
		target.addEventListener('scroll', follow, { passive: true });
		window.addEventListener('resize', follow);
		sized?.observe(scroller ?? node);

		return () => {
			cancelAnimationFrame(frame);
			target.removeEventListener('scroll', follow);
			window.removeEventListener('resize', follow);
			sized?.disconnect();
		};
	}, [isLong, list, talls]);

	if (!isLong) return tall.map((_, row) => ({ row }));

	return treeLayoutOf(
		treeWindowOf({ ...metrics, heights: metrics, talls }),
		pinned,
		talls,
		metrics,
	);
};
