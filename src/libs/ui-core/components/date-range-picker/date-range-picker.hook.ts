import {
	type ChangeEvent,
	type ClipboardEvent,
	type KeyboardEvent,
	type RefObject,
} from 'react';
import { displayIsoDate } from '../../format/iso-date.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useMaskedPickerField } from '../../internal/picker-field/use-masked-picker-field.hook.ts';
import { useValidity } from '../../internal/use-validity.hook.ts';
import { writeInput } from '../../internal/write-input.ts';
import { type DateRange } from '../calendar/calendar.model.ts';
import {
	calendarRangeOf,
	type DateRangeProblem,
	displayRange,
	fromInterval,
	maskPastedRange,
	maskTypedRange,
	RANGE_DIGITS,
	type RangeLimits,
	readRange,
	toInterval,
} from './date-range.model.ts';

/** How the locale writes a period, for the texts that say it: `{format}` and `{example}`. */
export interface RangeBlanks {
	example: string;
	format: string;
}

/**
 * What is wrong with a period, in words: its limit stands for `{date}`, the shape of a period
 * for `{format}` and a period written so for `{example}`.
 */
const messageOf = (
	problem: DateRangeProblem | undefined,
	texts: UiTexts['dateRangeMessages'],
	{ max, min }: RangeLimits,
	{ blanks, locale }: { blanks: RangeBlanks; locale: string },
) =>
	problem &&
	texts[problem]
		.replace(
			'{date}',
			displayIsoDate(problem === 'min' ? min : max, locale),
		)
		.replace('{format}', blanks.format)
		.replace('{example}', blanks.example);

/**
 * The behaviour of a DateRangePicker: the field of a date picker made for two
 * dates (what is typed, shaped as the locale writes two dates, or pasted whole), what
 * is wrong with the period once the field is left, its calendar in range mode, and
 * the period it tells its parent and its form.
 *
 * @param options - the value, its limits, the elements involved and the handlers of the parent
 *
 * @returns the state of the field and of its calendar, and their handlers
 */
export const useDateRangePicker = ({
	blanks,
	defaultValue,
	input,
	limits,
	locale,
	messages,
	onChange,
	onKeyDown,
	onPaste,
	onSettle,
	onValueChange,
	root,
	value,
}: {
	blanks: RangeBlanks;
	defaultValue: DateRange | undefined;
	input: RefObject<HTMLInputElement | null>;
	limits: RangeLimits;
	locale: string;
	messages: UiTexts['dateRangeMessages'];
	onChange: ((event: ChangeEvent<HTMLInputElement>) => void) | undefined;
	onKeyDown: ((event: KeyboardEvent<HTMLInputElement>) => void) | undefined;
	onPaste: ((event: ClipboardEvent<HTMLInputElement>) => void) | undefined;
	onSettle: ((value: DateRange) => void) | undefined;
	onValueChange: ((value: DateRange) => void) | undefined;
	root: RefObject<HTMLElement | null>;
	value: DateRange | undefined;
}) => {
	// inside, a period is one interval text: what the shared field holds and compares
	const field = useMaskedPickerField({
		defaultValue: defaultValue && toInterval(defaultValue),
		digits: RANGE_DIGITS,
		input,
		onChange,
		onKeyDown,
		onSettle: onSettle && ((interval) => onSettle(fromInterval(interval))),
		root,
		value: value && toInterval(value),
		onValueChange:
			onValueChange &&
			((interval) => onValueChange(fromInterval(interval))),
		mask: (typed) => maskTypedRange(typed, locale),
		read: (text) => readRange(text, limits, locale),
		show: (interval) => displayRange(interval, locale),
	});

	// a missing period is the native required of the field; a wrong one stops the form too
	useValidity(
		input,
		field.pending === 'required'
			? undefined
			: messageOf(field.pending, messages, limits, { blanks, locale }),
	);

	return {
		...field,
		/** The period the calendar shows: a start typed alone waits for its end. */
		calendarRange: calendarRangeOf(field.text, locale),
		message: messageOf(field.problem, messages, limits, { blanks, locale }),
		/** The period, once whole and right: what the form gets. */
		range: fromInterval(field.value),
		handlePaste: (event: ClipboardEvent<HTMLInputElement>) => {
			onPaste?.(event);

			if (event.defaultPrevented || event.currentTarget.readOnly) return;

			// a period written whole is the period of the field, in the place of what it had
			const pasted = maskPastedRange(
				event.clipboardData.getData('text'),
				locale,
			);

			if (pasted === undefined) return;

			event.preventDefault();
			writeInput(event.currentTarget, pasted);
		},
		/** A period offered whole: the field takes it and the calendar closes. */
		pickPreset: (range: DateRange) =>
			field.pick(displayRange(toInterval(range), locale)),
		/** A day of the calendar: a start alone keeps it open; a whole period closes it. */
		pickRange: (range: DateRange) => {
			if (range.end) field.pick(displayRange(toInterval(range), locale));
			else field.pick(displayIsoDate(range.start, locale), false);
		},
	};
};
