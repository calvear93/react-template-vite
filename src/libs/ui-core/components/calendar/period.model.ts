import { monthNames } from '../../format/iso-date.ts';
import { byLocale } from '../../format/locale.ts';
import { clamp } from '../../internal/clamp.ts';
import { twoDigits } from '../../internal/two-digits.ts';
import { monthLabel } from './calendar.model.ts';

/** A month or a year of a grid of periods: what it shows, says and holds. */
export interface PeriodCell {
	/** What is shown: «November», «2026». */
	label: string;
	/** What it is in words, for assistive technology: «November 2026». */
	spoken: string;
	/** YYYY-MM for a month, YYYY for a year. */
	value: string;
}

/** The last year four digits write; the first one is 0. */
const LAST_YEAR = 9999;

/** As many years as a page of years shows: a decade. */
export const DECADE = 10;

const yearsFormat = byLocale(
	(locale) => new Intl.NumberFormat(locale, { useGrouping: false }),
);

/** A word standing alone, as a cell of a grid shows it: with its capital. */
const capitalize = (text: string, locale?: string) =>
	text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/**
 * A month as YYYY-MM.
 *
 * @param year - the year
 * @param month - the month, from 1
 *
 * @returns the ISO month
 */
export const toIsoMonth = (year: number, month: number) =>
	`${String(year).padStart(4, '0')}-${twoDigits(month)}`;

/**
 * The parts of an ISO month.
 *
 * @param value - a YYYY-MM text
 *
 * @returns [year, month (1-12)], or undefined when it is not a month
 */
export const isoMonthParts = (
	value: string | null | undefined,
): [year: number, month: number] | undefined => {
	const match = /^(?<year>\d{4})-(?<month>\d{2})$/u.exec(value ?? '');

	if (!match?.groups) return undefined;

	const month = Number(match.groups.month);

	return month >= 1 && month <= 12
		? [Number(match.groups.year), month]
		: undefined;
};

/**
 * Months added to an ISO month.
 *
 * @param value - a YYYY-MM month
 * @param months - how many months to add (negative to go back)
 *
 * @returns the new ISO month; the first or the last one a text writes (0000-01,
 *   9999-12) when it would go past it
 */
export const addToIsoMonth = (value: string, months: number) => {
	const [year, month] = isoMonthParts(value) ?? [1970, 1];
	// the months counted from January of the year 0, kept within those a text writes
	const index = Math.min(
		Math.max(year * 12 + month - 1 + months, 0),
		LAST_YEAR * 12 + 11,
	);

	return toIsoMonth(Math.floor(index / 12), (index % 12) + 1);
};

/**
 * Whether a text is a year of four digits.
 *
 * @param value - the text
 *
 * @returns whether it is a YYYY year
 */
export const isIsoYear = (value: string | null | undefined) =>
	/^\d{4}$/u.test(value ?? '');

/**
 * Years added to a year.
 *
 * @param value - a YYYY year; a text that is none counts from 1970, as a month does
 * @param years - how many years to add (negative to go back)
 *
 * @returns the new year; the first or the last one a text writes (0000, 9999) when it
 *   would go past it
 */
export const addToIsoYear = (value: string, years: number) => {
	const year = isIsoYear(value) ? Number(value) : 1970;

	return String(clamp(year + years, 0, LAST_YEAR)).padStart(4, '0');
};

/**
 * A text kept within two others of the same shape (months, years): their order is
 * that of their characters.
 *
 * @param value - the text
 * @param lower - the first allowed
 * @param upper - the last allowed
 *
 * @returns the value, or the limit it went over
 */
export const clampPeriod = (value: string, lower: string, upper: string) => {
	if (value < lower) return lower;

	return value > upper ? upper : value;
};

/**
 * The twelve months of a year, as a grid of months shows them.
 *
 * @example
 * ```ts
 * monthCells(2026)[10]; // { label: 'November', spoken: 'November 2026', value: '2026-11' }
 * monthCells(2026, 'es-CL')[10]; // { label: 'Noviembre', spoken: 'noviembre de 2026', value: '2026-11' }
 * ```
 *
 * @param year - the year
 * @param locale - the locale (default: the current one)
 *
 * @returns its months, from January
 */
export const monthCells = (year: number, locale?: string): PeriodCell[] =>
	monthNames(locale).map((name, index) => ({
		label: capitalize(name, locale),
		spoken: monthLabel(year, index + 1, locale),
		value: toIsoMonth(year, index + 1),
	}));

/**
 * The first year of the decade of a year.
 *
 * @param year - the year
 *
 * @returns 2020 for 2026
 */
export const decadeOf = (year: number) => Math.floor(year / DECADE) * DECADE;

/**
 * The years of the decade of a year, as a grid of years shows them.
 *
 * @param year - a year of the decade
 *
 * @returns its ten years, from the first
 */
export const yearCells = (year: number): PeriodCell[] =>
	Array.from({ length: DECADE }, (_, index) => {
		const value = String(decadeOf(year) + index).padStart(4, '0');

		return { label: value, spoken: value, value };
	});

/**
 * The years of a decade in words, as the language writes a range of numbers.
 *
 * @example
 * ```ts
 * decadeLabel(2026); // '2020-2029'
 * ```
 *
 * @param year - a year of the decade
 * @param locale - the locale (default: the current one)
 *
 * @returns its first and its last year
 */
export const decadeLabel = (year: number, locale?: string) =>
	yearsFormat(locale).formatRange(
		decadeOf(year),
		decadeOf(year) + DECADE - 1,
	);
