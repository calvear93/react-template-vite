const SCROLLS = /auto|overlay|scroll/u;

/**
 * The nearest ancestor that scrolls an element up and down (the content of an
 * AppShell, a panel), or `null` when it is the page itself. It is the root an
 * IntersectionObserver needs to tell where an element is in what scrolls it: the
 * viewport would not see an edge that is not its own.
 *
 * @param node - the element
 *
 * @returns the ancestor that scrolls it, or `null` for the page
 */
export const scrollParent = (node: Element | null) => {
	for (
		let parent = node?.parentElement;
		parent &&
		parent !== document.body &&
		parent !== document.documentElement;
		parent = parent.parentElement
	)
		if (SCROLLS.test(getComputedStyle(parent).overflowY)) return parent;

	return null;
};
