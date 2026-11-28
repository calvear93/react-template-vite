/*
 * A period of days as a DateRangePicker types, reads and sends it. Inside the field a
 * period is one ISO 8601 interval text («2026-11-01/2026-11-30», '' for none): the
 * value the shared field of the pickers holds and compares, as a date picker holds a
 * date. Out of it, a period is a `DateRange` of two ISO dates.
 */

import {
	addDays,
	addMonths,
	DATE_DIGITS,
	displayIsoDate,
	maskPastedDate,
	maskTypedDate,
	parseTypedDate,
} from '../../format/iso-date.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { type DateRange } from '../calendar/calendar.model.ts';

/** As many digits as a period has: those of its two dates. */
export const RANGE_DIGITS = DATE_DIGITS * 2;

/** What stands between the two dates of the field. */
export const RANGE_SEPARATOR = ' – ';

export type DateRangeProblem = keyof UiTexts['dateRangeMessages'];

/** The limits of a period: its first and last day allowed, and whether it is asked for. */
export interface RangeLimits {
	required: boolean;
	max?: string;
	min?: string;
}

/** A period offered as one press («Last 7 days»): its name, and its days from today. */
export interface DateRangePreset {
	label: string;
	/** The period, from today in the time zone of the app (YYYY-MM-DD). */
	range: (today: string) => DateRange;
}

/** The periods `useDateRangePresets` offers, by the name of their text. */
export type DateRangePeriod = keyof UiTexts['dateRangePresets'];

/**
 * Periods a list is often filtered by, from today: the last 7 and 30 days (today included),
 * this month so far, and the whole month before («Last month»: «Previous month» is the name
 * of the calendar's own arrow, in the same panel).
 */
export const DATE_RANGE_PERIODS: Record<
	DateRangePeriod,
	(today: string) => DateRange
> = {
	last7: (today) => ({ end: today, start: addDays(today, -6) }),
	last30: (today) => ({ end: today, start: addDays(today, -29) }),
	thisMonth: (today) => ({ end: today, start: `${today.slice(0, 8)}01` }),
	lastMonth: (today) => {
		const first = `${today.slice(0, 8)}01`;

		return { end: addDays(first, -1), start: addMonths(first, -1) };
	},
};

/**
 * A period as the interval text the field holds.
 *
 * @param range - the period
 *
 * @returns «start/end», or '' unless both are there
 */
export const toInterval = ({ end, start }: DateRange) =>
	start && end ? `${start}/${end}` : '';

/**
 * The period of an interval text.
 *
 * @param interval - «start/end», or ''
 *
 * @returns the period, '' in both ends for none
 */
export const fromInterval = (interval: string | undefined): DateRange => {
	const [start = '', end = ''] = interval ? interval.split('/') : [];

	return { end, start };
};

/**
 * An interval text as the field writes it.
 *
 * @param interval - «start/end», or ''
 * @param locale - the locale (default: the current one)
 *
 * @returns its two dates as the locale writes them, or '' for none
 */
export const displayRange = (interval: string | undefined, locale?: string) => {
	const { end, start } = fromInterval(interval);

	return start && end
		? `${displayIsoDate(start, locale)}${RANGE_SEPARATOR}${displayIsoDate(end, locale)}`
		: '';
};

/**
 * What is typed in the field, with the separators of each date and the one
 * between them as the digits come. A text that is not a period is left as it is;
 * every digit is kept, as in a date field.
 *
 * @example
 * ```ts
 * maskTypedRange('011120263011', 'es-CL'); // '01-11-2026 – 30-11'
 * ```
 *
 * @param text - what was typed or pasted
 * @param locale - the locale (default: the current one)
 *
 * @returns the text as the locale writes two dates, so far
 */
export const maskTypedRange = (text: string, locale?: string) => {
	if (!/^[\s\d\-./–—]*$/u.test(text)) return text;

	const digits = text.replaceAll(/\D/gu, '');
	const first = maskTypedDate(digits.slice(0, DATE_DIGITS), locale);
	const second = digits.slice(DATE_DIGITS);

	return second
		? `${first}${RANGE_SEPARATOR}${maskTypedDate(second, locale)}`
		: first;
};

/**
 * Two dates written whole, apart: by a dash with spaces, a long dash, «to», «until», «a»,
 * «al» or «hasta». Read once its spaces are one each, so no run of them is tried twice.
 */
const WRITTEN_RANGE = / ?[–—] ?| (?:-|al?|hasta|to|until) /u;

/** An ISO 8601 interval of two dates, as a system writes one. */
const SYSTEM_RANGE = /^\d{4}-\d{1,2}-\d{1,2}\/\d{4}-\d{1,2}-\d{1,2}$/u;

/**
 * A period pasted whole: two dates written whole, apart («1/11/2026 al 30/11/2026»,
 * «01-11-2026 – 30-11-2026») or an ISO interval («2026-11-01/2026-11-30»).
 *
 * @param text - what was pasted
 * @param locale - the locale (default: the current one)
 *
 * @returns the period as the field writes it, or undefined when it is not two whole dates
 */
export const maskPastedRange = (text: string, locale?: string) => {
	const written = text.trim().replaceAll(/\s+/gu, ' ');
	const parts = SYSTEM_RANGE.test(written)
		? written.split('/')
		: written.split(WRITTEN_RANGE);

	if (parts.length !== 2) return;

	const [start, end] = parts.map((part) => maskPastedDate(part, locale));

	return start && end ? `${start}${RANGE_SEPARATOR}${end}` : undefined;
};

/** The dates a text holds: each one a real date, or '' when it is not. */
const datesOf = (text: string, locale?: string) => {
	const digits = text.replaceAll(/\D/gu, '');

	return {
		digits: digits.length,
		end: parseTypedDate(digits.slice(DATE_DIGITS), locale) ?? '',
		start: parseTypedDate(digits.slice(0, DATE_DIGITS), locale) ?? '',
	};
};

/**
 * What a typed text is as a period, and its interval when it can be taken.
 *
 * @param text - what the field holds
 * @param limits - the first and last day allowed, and whether it is asked for
 * @param locale - the locale (default: the current one)
 *
 * @returns the interval ('' while there is none) and what is wrong, if anything
 */
export const readRange = (
	text: string,
	{ max, min, required }: RangeLimits,
	locale?: string,
): { value: string; problem?: DateRangeProblem } => {
	if (!text.trim())
		return required ? { problem: 'required', value: '' } : { value: '' };

	const { digits, end, start } = datesOf(text, locale);

	if (digits === DATE_DIGITS && start)
		return { problem: 'incomplete', value: '' };
	if (digits !== RANGE_DIGITS || !start || !end)
		return { problem: 'invalid', value: '' };
	if (end < start) return { problem: 'order', value: '' };
	if (min && start < min) return { problem: 'min', value: '' };
	if (max && end > max) return { problem: 'max', value: '' };

	return { value: `${start}/${end}` };
};

/**
 * The period a calendar shows for what the field holds: a start typed alone waits
 * for its end; an end before the start is none.
 *
 * @param text - what the field holds
 * @param locale - the locale (default: the current one)
 *
 * @returns the period, '' in what is not there
 */
export const calendarRangeOf = (text: string, locale?: string): DateRange => {
	const { end, start } = datesOf(text, locale);

	return { end: start && end && end >= start ? end : '', start };
};
