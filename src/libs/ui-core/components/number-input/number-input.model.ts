import { byLocale, getLocale } from '../../format/locale.ts';
import { clamp } from '../../internal/clamp.ts';

const separators = byLocale(
	(locale) =>
		new Intl.NumberFormat(locale)
			.formatToParts(1.5)
			.find((part) => part.type === 'decimal')?.value ?? '.',
);

/**
 * The decimal separator of a locale: what a number shows between its units and its decimals.
 *
 * @param locale - the locale (default: the current one)
 *
 * @returns `.` or `,` as the locale writes it
 */
export const decimalSeparator = (locale?: string) => separators(locale);

/** What a NumberInput takes: how many decimals, and whether it may be negative. */
export interface NumberShape {
	decimals: number;
	negative: boolean;
}

/**
 * What was typed, kept to a number of its shape: digits, one minus at the start when it
 * may be negative, and one decimal separator followed by no more than `decimals` digits.
 * Either separator a keyboard has (`,` or `.`) is taken as the decimal one, and shown as
 * the locale's; anything else is left out.
 *
 * @param typed - the text of the field
 * @param shape - its decimals and sign
 * @param locale - whose decimal separator it shows (default: the current one)
 *
 * @returns the text the field shows
 */
export const cleanNumber = (
	typed: string,
	{ decimals, negative }: NumberShape,
	locale?: string,
) => {
	const separator = decimalSeparator(locale);
	let text = '';
	let fraction = -1;

	for (const character of typed) {
		if (character >= '0' && character <= '9') {
			if (fraction >= decimals) continue;
			if (fraction >= 0) fraction++;
			text += character;
		} else if (character === '-' && negative && text === '') text = '-';
		else if (
			(character === ',' || character === '.') &&
			decimals > 0 &&
			fraction < 0
		) {
			fraction = 0;
			text += separator;
		}
	}

	return text;
};

/**
 * The number a text of the field stands for.
 *
 * @param text - a text as `cleanNumber` leaves it
 * @param locale - whose decimal separator it has (default: the current one)
 *
 * @returns the number, or `null` while there is none (empty, or only a sign or a separator)
 */
export const parseNumber = (text: string, locale?: string) => {
	if (!/\d/u.test(text)) return null;

	return Number(text.replace(decimalSeparator(locale), '.'));
};

/** One formatter for each locale and count of decimals, made the first time it is asked for (not at every render). */
const FORMATTERS = new Map<string, Intl.NumberFormat>();

/** The formatter of a number with `decimals` decimals at most in `locale`, no thousands separator. */
const formatterOf = (locale: string, decimals: number) => {
	const key = `${locale}|${decimals}`;
	let formatter = FORMATTERS.get(key);

	if (!formatter) {
		formatter = new Intl.NumberFormat(locale, {
			maximumFractionDigits: decimals,
			useGrouping: false,
		});
		FORMATTERS.set(key, formatter);
	}

	return formatter;
};

/**
 * A number as the field shows it: the locale's decimal separator, no thousands
 * separator (a measure is typed, not read in a table), no more than `decimals` decimals.
 *
 * @param value - the number, or `null` for none
 * @param decimals - how many decimals at most
 * @param locale - the locale (default: the current one)
 *
 * @returns the text; empty for none
 */
export const formatNumberText = (
	value: number | null | undefined,
	decimals: number,
	locale: string = getLocale(),
) =>
	value === null || value === undefined
		? ''
		: formatterOf(locale, decimals).format(value);

/**
 * A number moved by `delta`, kept within the limits and rounded to `decimals`, so a
 * step of 0.1 never leaves a 0.30000000000000004. Without a number it starts from 0,
 * or from the limit nearest to it.
 *
 * @param current - the number, or `null`
 * @param delta - what to add
 * @param limits - `min`, `max` and `decimals`
 *
 * @returns the new number
 */
export const stepNumber = (
	current: number | null,
	delta: number,
	{
		decimals,
		max = Infinity,
		min = -Infinity,
	}: { decimals: number; max?: number; min?: number },
) => {
	const next = current === null ? 0 : current + delta;
	const kept = clamp(next, min, max);

	return Number(kept.toFixed(decimals));
};
