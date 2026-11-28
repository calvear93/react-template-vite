import {
	type ChangeEvent,
	type ClipboardEvent,
	type KeyboardEvent,
	type RefObject,
} from 'react';
import {
	clampIsoDate,
	displayIsoDate,
	todayIso,
} from '../../format/iso-date.ts';
import { clampTime } from '../../format/time.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useMaskedPickerField } from '../../internal/picker-field/use-masked-picker-field.hook.ts';
import { useValidity } from '../../internal/use-validity.hook.ts';
import { writeInput } from '../../internal/write-input.ts';
import {
	DATE_TIME_DIGITS,
	displayIsoDateTime,
	draftOf,
	isoDateTimeParts,
	maskPastedDateTime,
	maskTypedDateTime,
	parseTypedDateTime,
} from './date-time.model.ts';

type DateTimeProblem = keyof UiTexts['dateTimeMessages'];

/** How the locale writes a date and a time, for the texts that say it: `{format}` and `{example}`. */
export interface DateTimeBlanks {
	example: string;
	format: string;
}

interface Limits {
	required: boolean;
	max?: string;
	min?: string;
}

/** What a typed text is as a date and a time, and its value when it can be taken. */
const readDateTime = (
	text: string,
	{ max, min, required }: Limits,
	locale: string,
): { value: string; problem?: DateTimeProblem } => {
	if (!text.trim())
		return { problem: required ? 'required' : undefined, value: '' };

	const value = parseTypedDateTime(text, locale);

	if (!value) {
		// a real date still waiting for its time is said as such
		const { date, time } = draftOf(text, locale);

		return { problem: date && !time ? 'incomplete' : 'invalid', value: '' };
	}

	if (min && value < min) return { problem: 'min', value: '' };
	if (max && value > max) return { problem: 'max', value: '' };

	return { value };
};

/**
 * What is wrong, in words: its limit stands for `{date}`, the shape of a date and a time for
 * `{format}` and one written so for `{example}`.
 */
const messageOf = (
	problem: DateTimeProblem | undefined,
	texts: UiTexts['dateTimeMessages'],
	{ max, min }: Limits,
	{ blanks, locale }: { blanks: DateTimeBlanks; locale: string },
) =>
	problem &&
	texts[problem]
		.replace(
			'{date}',
			displayIsoDateTime(problem === 'min' ? min : max, locale),
		)
		.replace('{format}', blanks.format)
		.replace('{example}', blanks.example);

/**
 * The behaviour of a DateTimePicker: what is typed in its field (shaped as the locale
 * writes a date, then hh:mm) or pasted whole and the value it says, what is wrong once the
 * field is left, its panel open or closed, the day and the time picked in it, and
 * the value it tells its parent and its form.
 *
 * @param options - the value, its limits, the elements involved and the handlers of the parent
 *
 * @returns the state of the field and of its panel, and their handlers
 */
export const useDateTimePicker = ({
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
	blanks: DateTimeBlanks;
	defaultValue: string | undefined;
	input: RefObject<HTMLInputElement | null>;
	limits: Limits;
	locale: string;
	messages: UiTexts['dateTimeMessages'];
	onChange: ((event: ChangeEvent<HTMLInputElement>) => void) | undefined;
	onKeyDown: ((event: KeyboardEvent<HTMLInputElement>) => void) | undefined;
	onPaste: ((event: ClipboardEvent<HTMLInputElement>) => void) | undefined;
	onValueChange: ((value: string) => void) | undefined;
	root: RefObject<HTMLElement | null>;
	value: string | undefined;
}) => {
	const field = useMaskedPickerField({
		defaultValue,
		digits: DATE_TIME_DIGITS,
		input,
		onChange,
		onKeyDown,
		onValueChange,
		root,
		value,
		mask: (typed, inserted) => maskTypedDateTime(typed, inserted, locale),
		read: (text) => readDateTime(text, limits, locale),
		show: (shown) => displayIsoDateTime(shown, locale),
	});
	const lower = isoDateTimeParts(limits.min);
	const upper = isoDateTimeParts(limits.max);
	const draft = draftOf(field.text, locale);
	// the day the time is for: the one picked, or today within the limits
	const day =
		draft.date ?? clampIsoDate(todayIso(), lower?.date, upper?.date);
	// the time is limited on the first and the last day only
	const timeLimits = {
		max: upper?.date === day ? upper.time : undefined,
		min: lower?.date === day ? lower.time : undefined,
	};

	// a missing value is the native required of the field; a wrong one stops the form too
	useValidity(
		input,
		field.pending === 'required'
			? undefined
			: messageOf(field.pending, messages, limits, { blanks, locale }),
	);

	return {
		...field,
		/** The first and the last day that can be picked. */
		days: { max: upper?.date, min: lower?.date },
		/** The day and the time picked so far, each shown in its part of the panel. */
		draft,
		message: messageOf(field.problem, messages, limits, { blanks, locale }),
		/** What the time can be on the day picked. */
		timeLimits,
		handlePaste: (event: ClipboardEvent<HTMLInputElement>) => {
			onPaste?.(event);

			if (event.defaultPrevented || event.currentTarget.readOnly) return;

			// a date and a time written whole take the place of what the field had; going
			// through the keys would read their digits one after another
			const pasted = maskPastedDateTime(
				event.clipboardData.getData('text'),
				locale,
			);

			if (pasted === undefined) return;

			event.preventDefault();
			writeInput(event.currentTarget, pasted);
		},
		/** A value of the foot: «Ahora» (`YYYY-MM-DDTHH:mm`), or '' for «Limpiar». */
		pick: (picked: string) =>
			field.pick(displayIsoDateTime(picked, locale)),
		/**
		 * A day of the calendar: its time stays. With a time it is a whole value and the
		 * panel closes; without one it waits for the time.
		 */
		pickDay: (picked: string) => {
			const date = displayIsoDate(picked, locale);

			field.pick(
				draft.time ? `${date} ${draft.time}` : date,
				Boolean(draft.time),
			);
		},
		/**
		 * A time of the panel, for the day picked (today, before one is); `done` closes
		 * the panel. An hour alone is kept within the limits of its day.
		 */
		pickTime: (picked: string, done: boolean) => {
			const time = done
				? picked
				: clampTime(picked, timeLimits.min, timeLimits.max);

			field.pick(`${displayIsoDate(day, locale)} ${time}`, done);
		},
	};
};
