import { datePattern } from '../../format/iso-date.ts';
import { isoMonthParts, toIsoMonth } from '../calendar/period.model.ts';

/** As many digits as a month has: two of its number, four of its year. */
export const MONTH_DIGITS = 6;

type MonthPart = 'month' | 'year';

/** How many figures each part of a month has. */
const SIZES = { month: 2, year: 4 } as const;

/** The order of a month as a system writes it: year, then month. */
const SYSTEM_ORDER: readonly MonthPart[] = ['year', 'month'];

const NOT_DIGITS = /\D/gu;

const isMonthPart = (part: string): part is MonthPart => part in SIZES;

/**
 * How a locale writes a month of a year in figures: the order of its date without the day,
 * and its separator (`11/2026` in the United States, `11-2026` in Chile, `2026/11` in Japan).
 *
 * @param locale - the locale (default: the current one)
 *
 * @returns the order of the month and the year, and what goes between them
 */
export const monthPattern = (locale?: string) => {
	const { order, separator } = datePattern(locale);

	return { order: order.filter((part) => isMonthPart(part)), separator };
};

/** The two parts of a month, already in figures, as a locale writes them. */
const written = (parts: Record<MonthPart, string>, locale?: string) => {
	const { order, separator } = monthPattern(locale);

	return order.map((part) => parts[part]).join(separator);
};

/**
 * What is typed in a month field, with its separator as the digits come: nothing typed is
 * refused, a text that is not a month is left as it is.
 *
 * @example
 * ```ts
 * maskTypedMonth('1120', 'en-US'); // '11/20'
 * maskTypedMonth('11/2026', 'es-CL'); // '11-2026'
 * ```
 *
 * @param text - what was typed or pasted
 * @param locale - the locale (default: the current one)
 *
 * @returns the text as the locale writes a month, so far
 */
export const maskTypedMonth = (text: string, locale?: string) => {
	if (!/^[\s\d\-./]*$/u.test(text)) return text;

	const { order, separator } = monthPattern(locale);
	const digits = text.replaceAll(NOT_DIGITS, '');
	const first = SIZES[order[0]];

	return [digits.slice(0, first), digits.slice(first)]
		.filter(Boolean)
		.join(separator);
};

/**
 * An ISO month as the locale writes it.
 *
 * @param value - a YYYY-MM text
 * @param locale - the locale (default: the current one)
 *
 * @returns the month in figures, or '' when it is not a month
 */
export const displayIsoMonth = (
	value: string | null | undefined,
	locale?: string,
) => {
	const parts = isoMonthParts(value);

	return parts
		? written(
				{
					month: String(parts[1]).padStart(2, '0'),
					year: String(parts[0]).padStart(4, '0'),
				},
				locale,
			)
		: '';
};

/**
 * What was typed (as the locale writes a month, with a dash, a slash, a dot or none) as an
 * ISO month.
 *
 * @param text - the typed month
 * @param locale - the locale (default: the current one)
 *
 * @returns YYYY-MM, or undefined when it is not a complete, real month
 */
export const parseTypedMonth = (text: string, locale?: string) => {
	const digits = text.replaceAll(NOT_DIGITS, '');

	if (digits.length !== MONTH_DIGITS) return;

	const { order } = monthPattern(locale);
	const first = SIZES[order[0]];
	const parts = {
		[order[0]]: Number(digits.slice(0, first)),
		[order[1]]: Number(digits.slice(first)),
	} as Record<MonthPart, number>;
	const value = toIsoMonth(parts.year, parts.month);

	return isoMonthParts(value) ? value : undefined;
};

/**
 * A month that was pasted whole («3/2026», «2026-03»): its parts are apart already, and a
 * month of one digit is not the start of a longer number. Its parts may come in the order of
 * the locale or as a system writes them (year first).
 *
 * @example
 * ```ts
 * maskPastedMonth('3/2026', 'es-CL'); // '03-2026'
 * maskPastedMonth('2026-03', 'en-US'); // '03/2026'
 * maskPastedMonth('0320'); // undefined: not a whole month
 * ```
 *
 * @param text - what was pasted
 * @param locale - the locale (default: the current one)
 *
 * @returns the month as the locale writes it, or undefined when the text is not a month
 *   written whole
 */
export const maskPastedMonth = (text: string, locale?: string) => {
	const pieces = text.trim().split(/[\s\-./]+/u);

	if (pieces.length !== 2 || pieces.some((piece) => !/^\d+$/u.test(piece)))
		return;

	const read = [monthPattern(locale).order, SYSTEM_ORDER].find((order) =>
		order.every((part, index) =>
			part === 'year'
				? pieces[index].length === SIZES.year
				: pieces[index].length <= SIZES.month,
		),
	);

	if (!read) return;

	const at = (part: MonthPart) => pieces[read.indexOf(part)];

	return written(
		{ month: at('month').padStart(2, '0'), year: at('year') },
		locale,
	);
};
