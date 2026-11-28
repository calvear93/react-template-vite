import { type RefObject, useLayoutEffect, useState } from 'react';
import {
	LIST_ROW_HEIGHT,
	type ListWindow,
	listWindowOf,
} from './list-window.model.ts';

/** What was measured of a long list: the height of a row, its scroll and the height in sight. */
interface ListMetrics {
	rowHeight: number;
	scrollTop: number;
	viewport: number;
}

const INITIAL: ListMetrics = {
	rowHeight: LIST_ROW_HEIGHT,
	scrollTop: 0,
	viewport: 0,
};

/** The element that scrolls the list: itself, or the nearest box around it that does. */
const scrollerOf = (node: HTMLElement) => {
	for (
		let element: HTMLElement | null = node;
		element;
		element = element.parentElement
	) {
		const { overflowY } = getComputedStyle(element);

		if (overflowY === 'auto' || overflowY === 'scroll') return element;
	}

	return node;
};

/**
 * The window of a long list: the rows in sight and a few around them. It measures a
 * row and the height in sight, and follows the scroll of whatever scrolls the list,
 * once a frame; the list is drawn again only when the scroll reaches rows that are
 * not there. A short list (`enabled` false) is drawn whole and measures nothing.
 *
 * @param list - the element of the list
 * @param count - how many rows it has
 * @param enabled - whether it is long enough to draw by window
 *
 * @returns the rows to draw and the height of a row
 */
export const useListWindow = (
	list: RefObject<HTMLElement | null>,
	count: number,
	enabled: boolean,
): { rowHeight: number; window: ListWindow } => {
	const [metrics, setMetrics] = useState(INITIAL);

	useLayoutEffect(() => {
		const node = list.current;

		if (!enabled || !node) return;

		const scroller = scrollerOf(node);
		let frame = 0;

		const read = () => {
			frame = 0;

			const option = node.querySelector('[role="option"]');
			const measured = option?.getBoundingClientRect().height ?? 0;
			const offset =
				scroller === node
					? 0
					: node.getBoundingClientRect().top -
						scroller.getBoundingClientRect().top +
						scroller.scrollTop;
			const next: ListMetrics = {
				rowHeight: measured > 0 ? measured : LIST_ROW_HEIGHT,
				scrollTop: Math.max(0, scroller.scrollTop - offset),
				viewport: scroller.clientHeight,
			};

			// drawn again only when the rows in the page are other ones
			setMetrics((current) => {
				const before = listWindowOf({ ...current, count });
				const after = listWindowOf({ ...next, count });

				return before.start === after.start && before.end === after.end
					? current
					: next;
			});
		};

		const follow = () => {
			frame ||= requestAnimationFrame(read);
		};

		read();
		scroller.addEventListener('scroll', follow, { passive: true });

		return () => {
			cancelAnimationFrame(frame);
			scroller.removeEventListener('scroll', follow);
		};
	}, [count, enabled, list]);

	return {
		rowHeight: metrics.rowHeight,
		window: enabled
			? listWindowOf({ ...metrics, count })
			: { end: count, start: 0 },
	};
};

/**
 * Brings an option of a list into sight, unless it already is: no layout of the
 * whole list for a move that stays in view.
 *
 * @param node - the option
 */
export const revealOption = (node: HTMLElement | null) => {
	if (!node) return;

	const scroller = scrollerOf(node.parentElement ?? node);
	const box = node.getBoundingClientRect();
	const view = scroller.getBoundingClientRect();

	if (box.height > 0 && box.top >= view.top && box.bottom <= view.bottom)
		return;

	if (typeof node.scrollIntoView === 'function')
		node.scrollIntoView({ block: 'nearest' });
};
