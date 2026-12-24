/**
 * Whether the text of an element is cut by its box. One that is not drawn cannot tell:
 * it counts as cut, so what it says is still offered whole.
 *
 * @example
 * ```ts
 * isCut(cell) ? text : '';
 * ```
 *
 * @param element - the box that cuts its text
 *
 * @returns whether part of its text is out of sight
 */
export const isCut = (element: Element | null): boolean =>
	!element?.clientWidth || element.scrollWidth > element.clientWidth;
