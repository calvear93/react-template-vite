import { useLocation } from '#libs/router';
import { type RefObject, useEffect } from 'react';

/**
 * Takes the person to the example the address names (`/ui/enter#pininput`), through its
 * link in the index: it takes the focus and stays marked, as when it is pressed, but the
 * page is there at once instead of scrolling all the way.
 *
 * It waits a frame, for the shell starts a new page at its top after the effects of the
 * page. Under the search it waits for it to leave and one frame more, for as it leaves it
 * gives the focus back to what had it. Following the same link again goes back to the
 * example.
 *
 * @param index - the index of the examples
 */
export const useExampleAnchor = (index: RefObject<HTMLElement | null>) => {
	const { hash, key } = useLocation();

	useEffect(() => {
		if (!hash) return;

		let frame = 0;

		const go = () => {
			const link = [...(index.current?.querySelectorAll('a') ?? [])].find(
				(each) => each.getAttribute('href') === hash,
			);

			link?.click();
			if (link)
				document
					.getElementById(hash.slice(1))
					?.scrollIntoView({ behavior: 'instant', block: 'start' });
		};

		const wait = () => {
			frame = requestAnimationFrame(
				document.querySelector('dialog[open]') ? wait : go,
			);
		};

		wait();

		return () => cancelAnimationFrame(frame);
	}, [hash, index, key]);
};
