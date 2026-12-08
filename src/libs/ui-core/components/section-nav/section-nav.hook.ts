import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { scrollParent } from '../../internal/scroll-parent.ts';

/** How long a section gone to stays the current one if the scroll never says it ended. */
const PIN_MS = 1000;

/**
 * Whether the person asked for less motion: the kit's choice on `<html>`
 * (`data-motion`), or the system's while there is none.
 *
 * @returns whether to move at once
 */
const isMotionReduced = () => {
	const { motion } = document.documentElement.dataset;

	if (motion) return motion === 'reduce';

	return (
		typeof matchMedia === 'function' &&
		matchMedia('(prefers-reduced-motion: reduce)').matches
	);
};

/**
 * The section of a long page the person is reading, and the way to go to one.
 *
 * A section is being read while it crosses the upper part of what scrolls it (an
 * IntersectionObserver in that scroll container, its lower 55 % left out); of the
 * ones that do, the first in the order of the list. Without IntersectionObserver
 * only a section gone to is marked.
 *
 * Going to a section scrolls it to the top (smoothly, unless the person asked for
 * less motion) and gives it the focus, so the keyboard goes on from there. It stays
 * the current one until the scroll ends: a short last section that never reaches
 * the top is still the one marked.
 *
 * @param ids - the ids of the sections, in their order on the page
 *
 * @returns the id of the current section, and the click of a link to one
 */
export const useSectionNav = (ids: readonly string[]) => {
	const [current, setCurrent] = useState<string>();
	const pinned = useRef<string>(undefined);
	const key = ids.join('\n');

	useEffect(() => {
		if (typeof IntersectionObserver !== 'function') return;

		const order = key.split('\n');
		const targets = order
			.map((id) => document.getElementById(id))
			.filter((node) => node !== null);

		if (targets.length === 0) return;

		const crossing = new Map<string, boolean>();
		const sight = new IntersectionObserver(
			(entries) => {
				for (const entry of entries)
					crossing.set(entry.target.id, entry.isIntersecting);

				const first = order.find((id) => crossing.get(id));

				if (first && !pinned.current) setCurrent(first);
			},
			{ root: scrollParent(targets[0]), rootMargin: '0px 0px -55% 0px' },
		);

		for (const target of targets) sight.observe(target);

		return () => sight.disconnect();
	}, [key]);

	const goTo = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
		const target = document.getElementById(id);

		if (!target) return;

		// the page moves, not the address: a hash would be one more step back for the router
		event.preventDefault();
		setCurrent(id);
		pinned.current = id;

		const root = scrollParent(target) ?? globalThis;
		const release = () => {
			if (pinned.current === id) pinned.current = undefined;
		};

		root.addEventListener('scrollend', release, { once: true });
		setTimeout(release, PIN_MS);

		target.scrollIntoView?.({
			behavior: isMotionReduced() ? 'instant' : 'smooth',
			block: 'start',
		});

		// what it holds can take the focus on its own: the section only by program
		if (!target.hasAttribute('tabindex')) target.tabIndex = -1;

		target.focus({ preventScroll: true });
	};

	return { current, goTo };
};
