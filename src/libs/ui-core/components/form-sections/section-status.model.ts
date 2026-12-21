import { type SectionNavItem } from '../section-nav/SectionNav.tsx';

/** How a section of a form is: its state and how many data it still needs. */
export type SectionStatus = Pick<SectionNavItem, 'missing' | 'state'>;

type Control =
	| HTMLButtonElement
	| HTMLInputElement
	| HTMLSelectElement
	| HTMLTextAreaElement;

const isAsked = (control: Control, section: Element) => {
	if ('required' in control && control.required) return true;

	// a composite control says it on itself or on the group its inputs are in
	const group = control.closest("[aria-required='true']");

	return group !== null && section.contains(group);
};

/**
 * How a section of a form is, from what the browser says of its controls: each one
 * that would stop the submit (empty and required, or not right yet) is a datum
 * missing; the radios of one name are one. What is disabled does not count.
 *
 * @param section - the element that holds the controls
 * @param isSent - whether the person tried to send the form: what is missing is an error
 *
 * @returns `optional` when it asks for nothing
 */
export const readSectionStatus = (
	section: Element,
	isSent: boolean,
): SectionStatus => {
	const controls = [
		...section.querySelectorAll<Control>('button, input, select, textarea'),
	].filter((control) => control.willValidate);
	const wrong = new Set(
		controls
			.filter((control) => !control.validity.valid)
			.map((control) =>
				control.type === 'radio' && control.name
					? control.name
					: control,
			),
	);

	if (wrong.size > 0)
		return { missing: wrong.size, state: isSent ? 'error' : 'incomplete' };

	return {
		state: controls.some((control) => isAsked(control, section))
			? 'complete'
			: 'optional',
	};
};
