import { type ChangeEvent, type KeyboardEvent, useRef, useState } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { useValidity } from '../../internal/use-validity.hook.ts';
import {
	cleanNumber,
	formatNumberText,
	parseNumber,
	stepNumber,
} from './number-input.model.ts';

/** What a NumberInput says when its text is not a number, or one out of its limits (written with its unit). */
export type NumberInputMessages = UiTexts['numberMessages'];

/** The limits of a number and how it is written. */
interface NumberLimits {
	decimals: number;
	max?: number;
	min?: number;
}

/** What is wrong with a text, if anything. */
const problemOf = (
	text: string,
	{ max, min }: NumberLimits,
	locale: string,
) => {
	const number = parseNumber(text, locale);

	if (number === null) return text === '' ? undefined : 'invalid';
	if (min !== undefined && number < min) return 'min';
	if (max !== undefined && number > max) return 'max';
};

/** What is wrong with a text, in words: a limit written with its unit. */
const messageOf = (
	text: string,
	limits: NumberLimits,
	{
		locale,
		texts,
		unit,
	}: { locale: string; texts: NumberInputMessages; unit: string | undefined },
) => {
	const problem = problemOf(text, limits, locale);

	if (!problem) return;
	if (problem === 'invalid') return texts.invalid;

	const limit = formatNumber(
		problem === 'min' ? limits.min : limits.max,
		locale,
	);

	return texts[problem](unit ? `${limit} ${unit}` : limit);
};

/**
 * The behaviour of a NumberInput: the text typed, kept to a number of its shape; the
 * value given from outside, the reset of its form, the keys that move it, and what is
 * wrong with it, told to the form at once and shown once the field is left.
 *
 * @param options - the limits, the value and the listeners of the field
 *
 * @returns its text and number, what it says is wrong, and the handlers of its input
 */
export const useNumberInput = ({
	defaultValue,
	isLocked,
	limits,
	messages,
	onValueChange,
	step,
	unit,
	value,
}: UseNumberInputOptions) => {
	const { decimals, max, min } = limits;
	const { locale } = useLocale();
	const texts = { ...useTexts().numberMessages, ...defined(messages) };
	const input = useRef<HTMLInputElement>(null);
	// `null` is a number that was given, the empty one: only without a `value` does the
	// field start with its `defaultValue`
	const [text, setText] = useState(() =>
		formatNumberText(
			value === undefined ? defaultValue : value,
			decimals,
			locale,
		),
	);
	const [lastValue, setLastValue] = useState(value);
	const [isChecked, setIsChecked] = useState(false);

	// a new value from outside replaces what was typed, unless it is the same number
	if (value !== lastValue) {
		setLastValue(value);

		if (value !== undefined && parseNumber(text, locale) !== value)
			setText(formatNumberText(value, decimals, locale));
	}

	const number = parseNumber(text, locale);
	const problem = messageOf(text, limits, { locale, texts, unit });

	// a text that is not a number, or one out of the limits, stops the form, with why
	useValidity(input, problem);

	// a reset form puts the field back to its first number
	useFormReset(input, () => {
		const first = formatNumberText(defaultValue, decimals, locale);

		setText(first);
		setIsChecked(false);

		if (first !== text) onValueChange?.(parseNumber(first, locale));
	});

	/** Puts a text in the field and tells its number. */
	const show = (next: string) => {
		setText(next);

		// a message on screen follows the number; once gone, the next one waits for the blur
		if (!problemOf(next, limits, locale)) setIsChecked(false);

		onValueChange?.(parseNumber(next, locale));
	};

	/** Moves the number by `delta`, within the limits. */
	const move = (delta: number) => {
		show(
			formatNumberText(
				stepNumber(number, delta, limits),
				decimals,
				locale,
			),
		);
	};

	/** Puts a limit in the field, when there is one. */
	const goTo = (limit: number | undefined) =>
		limit === undefined
			? undefined
			: () => show(formatNumberText(limit, decimals, locale));

	const keys: Record<string, (() => void) | undefined> = {
		End: goTo(max),
		Home: goTo(min),
		ArrowDown: () => move(-step),
		ArrowUp: () => move(step),
		PageDown: () => move(-step * 10),
		PageUp: () => move(step * 10),
	};

	return {
		input,
		message: isChecked ? problem : undefined,
		move,
		number,
		text,
		handleBlur: () => {
			// what is left is tidied: no zeros before the units, none after the decimals
			if (number !== null)
				setText(formatNumberText(number, decimals, locale));

			setIsChecked(problem !== undefined);
		},
		handleChange: (event: ChangeEvent<HTMLInputElement>) => {
			show(
				cleanNumber(
					event.target.value,
					{ decimals, negative: min === undefined || min < 0 },
					locale,
				),
			);
		},
		handleKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
			const action = keys[event.key];

			if (!action || isLocked || event.defaultPrevented) return;

			event.preventDefault();
			action();
		},
	};
};

export interface UseNumberInputOptions {
	/** The number it starts with, and goes back to when its form is reset. */
	defaultValue: number | undefined;
	/** A disabled or read-only field: the keys do not move it. */
	isLocked: boolean;
	limits: NumberLimits;
	messages: Partial<NumberInputMessages> | undefined;
	step: number;
	unit: string | undefined;
	/** The number given from outside; `undefined` leaves it to the field. */
	value: number | null | undefined;
	onValueChange?: (value: number | null) => void;
}
