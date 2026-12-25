/**
 * Whether something on top of the page takes the keyboard, a dialog or a tour: a
 * shortcut that leaves the page would drop what is being done there.
 *
 * @returns whether the page is covered
 */
export const isPageCovered = () =>
	document.querySelector('dialog[open], [data-tour-card]') !== null;
