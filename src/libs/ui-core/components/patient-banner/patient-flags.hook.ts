import { useEffect, useRef, useState } from 'react';
import { countFitting } from './patient-banner.model.ts';

/** The room kept for the count of the rest («+2») before it is drawn and measured, in px. */
const MORE_WIDTH = 44;

const widthOf = (element: Element) => element.getBoundingClientRect().width;

/**
 * The width a flag takes when nothing cuts it: its box, and what its label
 * (`[data-label]`) hides behind its ellipsis. The first flag of the line gives
 * way when there is no room: measured as it is drawn, it would seem to fit.
 */
const fullWidthOf = (flag: Element) => {
	const label = flag.querySelector('[data-label]');

	return widthOf(flag) + (label ? label.scrollWidth - label.clientWidth : 0);
};

/**
 * How many flags of a PatientBanner are shown. Whole, all of them: they wrap.
 * Folded to one line, the ones that fit, the rest behind a count: a
 * ResizeObserver on the list measures the flags (`[data-flag]`, all of them laid
 * out, the hidden ones too) against the room the list was left, again every time
 * that room changes. Where there is no ResizeObserver every flag stays.
 *
 * @param options - how many flags there are, and whether the banner is folded
 *
 * @returns the ref of the list and how many flags to show
 */
export const usePatientFlags = ({
	count,
	isCompact,
}: {
	count: number;
	isCompact: boolean;
}) => {
	const list = useRef<HTMLUListElement>(null);
	const [fitting, setFitting] = useState(count);
	const visible = isCompact ? Math.min(fitting, count) : count;
	const hasMore = visible < count;

	useEffect(() => {
		const node = list.current;

		if (!node || !isCompact || typeof ResizeObserver !== 'function') return;

		// it tells its first size as soon as it observes: the first measure
		const room = new ResizeObserver(() => {
			const more = node.querySelector(':scope > [data-more]');

			setFitting(
				countFitting({
					more: more ? widthOf(more) : MORE_WIDTH,
					room: widthOf(node),
					gap:
						Number.parseFloat(getComputedStyle(node).columnGap) ||
						0,
					widths: [
						...node.querySelectorAll(':scope > [data-flag]'),
					].map(fullWidthOf),
				}),
			);
		});

		room.observe(node);

		return () => room.disconnect();
		// the count, once drawn, is measured with its real width
	}, [count, hasMore, isCompact]);

	return { list, visible };
};
