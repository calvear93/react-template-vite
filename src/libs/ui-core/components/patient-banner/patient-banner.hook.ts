import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isStuckAtTop } from './patient-banner.model.ts';

/**
 * Whether a sticky PatientBanner is stuck at the top of what scrolls (the page,
 * or the content of the AppShell): an IntersectionObserver watches its top edge,
 * which is clipped once it sticks. Nothing is measured on scroll, and where there
 * is no IntersectionObserver it never folds.
 *
 * Folded by itself, the banner keeps the room it took whole (a margin under it
 * makes up the difference): what follows does not move, so the browser does not
 * scroll back to keep it in place (scroll anchoring), which would unstick the
 * banner, unfold it, and start again.
 *
 * @param options - whether it sticks, and `compact` to decide it from outside
 *
 * @returns the ref of the banner and whether it is compact
 */
export const usePatientBanner = ({
	compact,
	sticky,
}: {
	compact: boolean | undefined;
	sticky: boolean;
}) => {
	const banner = useRef<HTMLElement>(null);
	// the height of the banner whole, taken when it sticks (before it folds)
	const fullHeight = useRef(0);
	const [isStuck, setIsStuck] = useState(false);
	const isFoldedByScroll = compact === undefined && sticky && isStuck;

	useEffect(() => {
		const node = banner.current;

		if (!node || !sticky || typeof IntersectionObserver !== 'function')
			return;

		let wasStuck = false;
		const sight = new IntersectionObserver(
			([entry]) => {
				const stuck = isStuckAtTop(entry);

				if (stuck && !wasStuck) fullHeight.current = node.offsetHeight;

				wasStuck = stuck;
				setIsStuck(stuck);
			},
			{ threshold: [1] },
		);

		sight.observe(node);

		return () => sight.disconnect();
	}, [sticky]);

	// before the paint: the room it leaves is made up in the same frame it folds
	useLayoutEffect(() => {
		const node = banner.current;

		if (!node) return;

		if (!isFoldedByScroll) {
			node.style.marginBlockEnd = '';

			return;
		}

		// all of its room first: measuring the folded banner lays the page out, and with
		// less room the scroll would be cut back to fit
		node.style.marginBlockEnd = `${fullHeight.current}px`;
		node.style.marginBlockEnd = `${Math.max(0, fullHeight.current - node.offsetHeight)}px`;
	}, [isFoldedByScroll]);

	return { banner, isCompact: compact ?? isFoldedByScroll };
};
