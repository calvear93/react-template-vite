import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { scrollParent } from '../../internal/scroll-parent.ts';

/** How long the scroll must be still to say it arrived, in milliseconds. */
const SETTLE_MS = 150;

/** How far the person must scroll from a section gone to for it to stop being the marked one, in px. */
const RELEASE_PX = 32;

/** A section gone to: the marked one until the person scrolls away from it. */
interface Pin {
	id: string;
	/** Where the scroll was when it arrived; not there yet without it. */
	from?: number;
}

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
 * Where the reading starts: just under the place a section gone to lands at, which
 * its `scroll-margin` leaves clear of what sticks to the top. From the very top, the
 * end of the section before it, out of sight behind a sticky bar, would be the one read.
 *
 * @param target - a section
 *
 * @returns the margin of the observer
 */
const readingMargin = (target: Element) => {
	const top = Number.parseFloat(getComputedStyle(target).scrollMarginTop);

	return `${-Math.ceil((top || 0) + 1)}px 0px -55% 0px`;
};

/**
 * The section of a long page the person is reading, and the way to go to one.
 *
 * A section is being read while it crosses the upper part of what scrolls it (an
 * IntersectionObserver in that scroll container, from where a section gone to lands
 * and without its lower 55 %); of the ones that do, the first in the order of the
 * list. At the end of the scroll it is the last one, which may be too short to reach
 * the top. Without IntersectionObserver only a section gone to is marked.
 *
 * Going to a section scrolls it to the top (smoothly, unless the person asked for
 * less motion) and gives it the focus, so the keyboard goes on from there. It stays
 * the marked one, wherever the scroll could take it, until the person scrolls away.
 *
 * @param ids - the ids of the sections, in their order on the page
 *
 * @returns the id of the current section, and the click of a link to one
 */
export const useSectionNav = (ids: readonly string[]) => {
	const [current, setCurrent] = useState<string>();
	const pin = useRef<Pin>(undefined);
	const settle = useRef<() => void>(undefined);
	const key = ids.join('\n');

	useEffect(() => {
		if (typeof IntersectionObserver !== 'function') return;

		const order = key.split('\n');
		const find = () =>
			order
				.map((id) => document.getElementById(id))
				.filter((node) => node !== null);
		let targets = find();

		if (!targets[0]) return;

		const root = scrollParent(targets[0]);
		const scroller = root ?? document.documentElement;
		const crossing = new Map<string, boolean>();
		let margin = '';
		let sight: IntersectionObserver | undefined;
		let timer: ReturnType<typeof setTimeout> | undefined;

		const read = () => {
			if (pin.current) return;

			const { clientHeight, scrollHeight, scrollTop } = scroller;
			const isAtEnd =
				scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2;
			const reading = isAtEnd
				? targets.at(-1)?.id
				: order.find((id) => crossing.get(id));

			if (reading) setCurrent(reading);
		};

		// watched again when the sections land somewhere else (the bar over them grew), or are
		// other elements with the same ids (drawn again, one that came later)
		const watch = () => {
			const now = find();

			if (!now[0]) return;

			const next = readingMargin(now[0]);
			const isSame =
				now.length === targets.length &&
				now.every((target, index) => target === targets[index]);

			if (next === margin && isSame) return;

			margin = next;
			targets = now;
			sight?.disconnect();
			crossing.clear();
			sight = new IntersectionObserver(
				(entries) => {
					for (const entry of entries)
						crossing.set(entry.target.id, entry.isIntersecting);

					read();
				},
				{ root, rootMargin: margin },
			);

			for (const target of targets) sight.observe(target);
		};

		const arrive = () => {
			clearTimeout(timer);
			timer = setTimeout(() => {
				if (pin.current) pin.current.from ??= scroller.scrollTop;
			}, SETTLE_MS);
		};

		const handleScroll = () => {
			const gone = pin.current;

			watch();

			if (gone?.from === undefined) {
				// still on its way: it arrived once it is still
				if (gone) arrive();
			} else if (Math.abs(scroller.scrollTop - gone.from) > RELEASE_PX)
				pin.current = undefined;

			read();
		};

		// the person takes over a scroll on its way: from here it is theirs
		const handleTakeOver = () => {
			if (pin.current) pin.current.from ??= scroller.scrollTop;
		};

		const source = root ?? globalThis;
		const passive = { passive: true };
		const sizes =
			typeof ResizeObserver === 'function'
				? new ResizeObserver(watch)
				: undefined;

		settle.current = arrive;
		watch();
		sizes?.observe(scroller);
		sizes?.observe(targets[0]);
		source.addEventListener('scroll', handleScroll, passive);
		source.addEventListener('wheel', handleTakeOver, passive);
		source.addEventListener('touchmove', handleTakeOver, passive);

		return () => {
			clearTimeout(timer);
			sight?.disconnect();
			sizes?.disconnect();
			source.removeEventListener('scroll', handleScroll);
			source.removeEventListener('wheel', handleTakeOver);
			source.removeEventListener('touchmove', handleTakeOver);
		};
	}, [key]);

	const goTo = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
		const target = document.getElementById(id);

		if (!target) return;

		// the page moves, not the address: a hash would be one more step back for the router
		event.preventDefault();
		setCurrent(id);
		pin.current = { id };
		settle.current?.();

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
