import { type RefObject, useLayoutEffect, useState } from 'react';
import { type SectionNavItem } from '../section-nav/SectionNav.tsx';

const isBefore = (one: SectionNavItem, other: SectionNavItem) => {
	const first = document.getElementById(one.id);
	const second = document.getElementById(other.id);

	if (!first || !second) return 0;

	return first.compareDocumentPosition(second) &
		Node.DOCUMENT_POSITION_FOLLOWING
		? -1
		: 1;
};

/**
 * The sections of a form that have a name, in their order on the page: each
 * FormSection adds itself while it is there.
 *
 * @returns the sections, and how one adds itself
 */
export const useRegisteredSections = () => {
	const [sections, setSections] = useState<readonly SectionNavItem[]>([]);
	// made once: a new one would make every section add itself again
	const [register] = useState(() => (section: SectionNavItem) => {
		setSections((now) =>
			[...now.filter(({ id }) => id !== section.id), section].toSorted(
				isBefore,
			),
		);

		return () =>
			setSections((now) => now.filter((item) => item !== section));
	});

	return { register, sections };
};

/**
 * Tells the styles of FormSections how tall its index is (`--ui-form-sections-nav`):
 * as a row over the form, a section gone to lands under it.
 *
 * @param root - the element of FormSections; the index is its first child
 * @param isShown - whether there is an index
 */
export const useNavSize = (
	root: RefObject<HTMLElement | null>,
	isShown: boolean,
) => {
	useLayoutEffect(() => {
		const node = root.current;
		const nav = isShown ? node?.firstElementChild : undefined;

		if (!node || !nav) return;

		const measure = () =>
			node.style.setProperty(
				'--ui-form-sections-nav',
				`${Math.ceil(nav.getBoundingClientRect().height)}px`,
			);

		measure();

		if (typeof ResizeObserver !== 'function') return;

		const sizes = new ResizeObserver(measure);

		sizes.observe(nav);

		return () => sizes.disconnect();
	}, [isShown, root]);
};
