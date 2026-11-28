import {
	type ChangeEvent,
	type ClipboardEvent,
	type KeyboardEvent,
	type RefObject,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useMaskedPickerField } from '../../internal/picker-field/use-masked-picker-field.hook.ts';
import { useValidity } from '../../internal/use-validity.hook.ts';
import { writeInput } from '../../internal/write-input.ts';
import { monthLabel } from '../calendar/calendar.model.ts';
import { isoMonthParts } from '../calendar/period.model.ts';
import {
	displayIsoMonth,
	maskPastedMonth,
	maskTypedMonth,
	MONTH_DIGITS,
	parseTypedMonth,
} from './month.model.ts';

type MonthProblem = keyof UiTexts['monthMessages'];

/** How the locale writes a month, for the texts that say it: `{format}` and `{example}`. */
export interface MonthBlanks {
	example: string;
	format: string;
}

interface Limits {
	required: boolean;
	max?: string;
	min?: string;
}

/** What a typed text is as a month, and its ISO value when it can be taken. */
const readMonth = (
	text: string,
	{ max, min, required }: Limits,
	locale: string,
): { value: string; problem?: MonthProblem } => {
	if (!text.trim())
		return { problem: required ? 'required' : undefined, value: '' };

	const value = parseTypedMonth(text, locale);

	if (!value) return { problem: 'invalid', value: '' };
	if (min && value < min) return { problem: 'min', value: '' };
	if (max && value > max) return { problem: 'max', value: '' };

	return { value };
};

/** A limit in words: «November 2026». */
const spokenMonth = (value: string | undefined, locale: string) => {
	const parts = isoMonthParts(value);

	return parts ? monthLabel(parts[0], parts[1], locale) : '';
};

/**
 * What is wrong with a month, in words: its limit stands for `{month}`, the shape of a month
 * for `{format}` and a month written so for `{example}`.
 */
const messageOf = (
	problem: MonthProblem | undefined,
	texts: UiTexts['monthMessages'],
	{ max, min }: Limits,
	{ blanks, locale }: { blanks: MonthBlanks; locale: string },
) =>
	problem &&
	texts[problem]
		.replace('{month}', spokenMonth(problem === 'min' ? min : max, locale))
		.replace('{format}', blanks.format)
		.replace('{example}', blanks.example);

/**
 * The behaviour of a MonthPicker: what is typed in its field (shaped as the locale writes
 * a month) or
 * pasted whole and the month it says, what is wrong with it once the field is left,
 * its list of months open or closed, and the value it tells its parent and its form.
 *
 * @param options - the value, its limits, the elements involved and the handlers of the parent
 *
 * @returns the state of the field and of its list, and their handlers
 */
export const useMonthPicker = ({
	blanks,
	defaultValue,
	input,
	limits,
	locale,
	messages,
	onChange,
	onKeyDown,
	onPaste,
	onValueChange,
	root,
	value,
}: {
	blanks: MonthBlanks;
	defaultValue: string | undefined;
	input: RefObject<HTMLInputElement | null>;
	limits: Limits;
	locale: string;
	messages: UiTexts['monthMessages'];
	onChange: ((event: ChangeEvent<HTMLInputElement>) => void) | undefined;
	onKeyDown: ((event: KeyboardEvent<HTMLInputElement>) => void) | undefined;
	onPaste: ((event: ClipboardEvent<HTMLInputElement>) => void) | undefined;
	onValueChange: ((value: string) => void) | undefined;
	root: RefObject<HTMLElement | null>;
	value: string | undefined;
}) => {
	const field = useMaskedPickerField({
		defaultValue,
		digits: MONTH_DIGITS,
		input,
		onChange,
		onKeyDown,
		onValueChange,
		root,
		value,
		mask: (typed) => maskTypedMonth(typed, locale),
		read: (text) => readMonth(text, limits, locale),
		show: (month) => displayIsoMonth(month, locale),
	});

	// a missing month is the native required of the field; a wrong one stops the form too
	useValidity(
		input,
		field.pending === 'required'
			? undefined
			: messageOf(field.pending, messages, limits, { blanks, locale }),
	);

	return {
		...field,
		message: messageOf(field.problem, messages, limits, { blanks, locale }),
		/** The month of the list, or none: the field takes it and gets the focus back. */
		pick: (month: string) => field.pick(displayIsoMonth(month, locale)),
		handlePaste: (event: ClipboardEvent<HTMLInputElement>) => {
			onPaste?.(event);

			if (event.defaultPrevented || event.currentTarget.readOnly) return;

			// a month written whole («3/2026») is the month of the field, in the place of
			// what it had: going through the keys would read «32-026»
			const pasted = maskPastedMonth(
				event.clipboardData.getData('text'),
				locale,
			);

			if (pasted === undefined) return;

			event.preventDefault();
			writeInput(event.currentTarget, pasted);
		},
	};
};
