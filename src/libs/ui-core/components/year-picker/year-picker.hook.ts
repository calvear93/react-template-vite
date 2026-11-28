import { type ChangeEvent, type KeyboardEvent, type RefObject } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useMaskedPickerField } from '../../internal/picker-field/use-masked-picker-field.hook.ts';
import { useValidity } from '../../internal/use-validity.hook.ts';
import {
	displayYear,
	maskTypedYear,
	parseTypedYear,
	YEAR_DIGITS,
} from './year.model.ts';

type YearProblem = keyof UiTexts['yearMessages'];

interface Limits {
	required: boolean;
	max?: string;
	min?: string;
}

/** What a typed text is as a year, and its value when it can be taken. */
const readYear = (
	text: string,
	{ max, min, required }: Limits,
): { value: string; problem?: YearProblem } => {
	if (!text.trim())
		return { problem: required ? 'required' : undefined, value: '' };

	const value = parseTypedYear(text);

	if (!value) return { problem: 'invalid', value: '' };
	if (min && value < min) return { problem: 'min', value: '' };
	if (max && value > max) return { problem: 'max', value: '' };

	return { value };
};

/** What is wrong with a year, in words: its limit stands for `{year}`. */
const messageOf = (
	problem: YearProblem | undefined,
	texts: UiTexts['yearMessages'],
	{ max, min }: Limits,
) =>
	problem &&
	texts[problem].replace('{year}', (problem === 'min' ? min : max) ?? '');

/**
 * The behaviour of a YearPicker: the year typed in its field, what is wrong with it
 * once the field is left, its list of years open or closed, and the value it tells
 * its parent and its form.
 *
 * @param options - the value, its limits, the elements involved and the handlers of the parent
 *
 * @returns the state of the field and of its list, and their handlers
 */
export const useYearPicker = ({
	defaultValue,
	input,
	limits,
	messages,
	onChange,
	onKeyDown,
	onValueChange,
	root,
	value,
}: {
	defaultValue: string | undefined;
	input: RefObject<HTMLInputElement | null>;
	limits: Limits;
	messages: UiTexts['yearMessages'];
	onChange: ((event: ChangeEvent<HTMLInputElement>) => void) | undefined;
	onKeyDown: ((event: KeyboardEvent<HTMLInputElement>) => void) | undefined;
	onValueChange: ((value: string) => void) | undefined;
	root: RefObject<HTMLElement | null>;
	value: string | undefined;
}) => {
	const field = useMaskedPickerField({
		defaultValue,
		digits: YEAR_DIGITS,
		input,
		mask: maskTypedYear,
		onChange,
		onKeyDown,
		onValueChange,
		root,
		show: displayYear,
		value,
		read: (text) => readYear(text, limits),
	});

	// a missing year is the native required of the field; a wrong one stops the form too
	useValidity(
		input,
		field.pending === 'required'
			? undefined
			: messageOf(field.pending, messages, limits),
	);

	return {
		...field,
		message: messageOf(field.problem, messages, limits),
		/** The year of the list, or none: the field takes it and gets the focus back. */
		pick: (year: string) => field.pick(displayYear(year)),
	};
};
