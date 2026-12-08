import { type RefObject, useEffect, useState } from 'react';
import { scrollParent } from '../../internal/scroll-parent.ts';

/**
 * Whether a bar stuck to the bottom of what scrolls it has content under it. The
 * bar sticks two pixels beyond that bottom (`inset-block-end: -2px`; the bottom is
 * inside the padding of what scrolls), so while it is stuck it is never whole in
 * sight: an IntersectionObserver on the bar itself, in what scrolls it (with a
 * pixel of slack, since at its place a bar may end a fraction of one below), tells it without a sentinel element in the page. Without
 * IntersectionObserver it is never stuck (no shadow, nothing else changes).
 *
 * @param bar - the bar
 * @param isSticky - whether the bar sticks at all
 *
 * @returns whether content scrolls under it
 */
export const useStuckToBottom = (
	bar: RefObject<HTMLElement | null>,
	isSticky: boolean,
) => {
	const [isStuck, setIsStuck] = useState(false);

	useEffect(() => {
		const node = bar.current;

		if (!node || !isSticky || typeof IntersectionObserver !== 'function')
			return;

		const root = scrollParent(node);
		// a sticky bar stops at the padding of what scrolls it, not at its edge: the bottom of
		// what it is watched in comes up by that padding
		const padding = root
			? Number.parseFloat(getComputedStyle(root).paddingBlockEnd) || 0
			: 0;
		const sight = new IntersectionObserver(
			([entry]) => {
				const bottom = entry.rootBounds?.bottom ?? Infinity;

				// cut at the bottom edge: what is cut at the top is a bar scrolled away
				setIsStuck(
					entry.intersectionRatio < 1 &&
						entry.boundingClientRect.bottom > bottom,
				);
			},
			{
				root,
				rootMargin: `0px 0px ${1 - padding}px 0px`,
				threshold: [1],
			},
		);

		sight.observe(node);

		return () => sight.disconnect();
	}, [bar, isSticky]);

	return isSticky && isStuck;
};
