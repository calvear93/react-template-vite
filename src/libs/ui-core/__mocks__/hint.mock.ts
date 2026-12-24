import { fireEvent } from '@testing-library/react';

/** The bubble in sight of the Tooltip around a control. */
const bubbleOf = (control: Element) =>
	control
		.closest('[role="presentation"]')
		?.querySelector('[data-opened-by]') ?? null;

/**
 * Tells whether the hint of a control is in sight.
 *
 * @param control - the control, or what stands for it
 *
 * @returns whether its bubble shows
 */
export const isHinted = (control: Element): boolean =>
	bubbleOf(control) !== null;

/**
 * Reads the hint a control shows in the Tooltip of the kit: it brings the focus to it,
 * reads the bubble and takes the focus away.
 *
 * @example
 * ```ts
 * expect(hintOf(select)).toBe('Discharge');
 * ```
 *
 * @param control - the control, or what stands for it
 *
 * @returns the hint, or an empty text when none shows
 */
export const hintOf = (control: Element): string => {
	fireEvent.focus(control);

	const text = bubbleOf(control)?.textContent ?? '';

	fireEvent.blur(control);

	return text;
};
