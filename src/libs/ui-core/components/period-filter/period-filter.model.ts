/*
 * The rules of the period of a list: which period its field shows, and from which day its
 * frequent periods count. A period is a `DateRange` of two ISO dates, both '' for none.
 */

import { type DateRange } from '../calendar/calendar.model.ts';
import { type DateRangePreset } from '../date-range-picker/date-range.model.ts';

/** No period. */
export const NO_PERIOD: DateRange = { end: '', start: '' };

/**
 * Whether two periods are the same one: the same days, or none in both.
 *
 * @param one - a period
 * @param other - another one
 *
 * @returns whether they are the same
 */
export const isSamePeriod = (one: DateRange, other: DateRange) =>
	one.start === other.start && one.end === other.end;

/**
 * Whether a period holds one end only: an address written by hand, or kept from two separate
 * date filters. A server that fills the other end reads a period the field does not show.
 *
 * @param period - what an address says
 *
 * @returns whether one end is missing
 */
export const isHalfPeriod = ({
	end,
	start,
}: {
	end?: string | null;
	start?: string | null;
}) => Boolean(start) !== Boolean(end);

/**
 * A period only when it is whole.
 *
 * @param period - a period, whole or not
 *
 * @returns the period, or none when an end is missing
 */
export const wholePeriod = (period: DateRange | undefined): DateRange =>
	period?.start && period.end
		? { end: period.end, start: period.start }
		: NO_PERIOD;

/**
 * The frequent periods, counted from the day of the application.
 *
 * @param presets - the periods, each from the day it is given
 * @param today - gives that day (YYYY-MM-DD); while it gives none, they count from the one of the browser
 *
 * @returns the periods for the field
 */
export const presetsFrom = (
	presets: readonly DateRangePreset[],
	today: () => string | undefined,
): readonly DateRangePreset[] =>
	presets.map((preset) => ({
		...preset,
		range: (browserDay) => preset.range(today() || browserDay),
	}));

/**
 * The period the field shows: the one of the person or, while there is none and they are not
 * writing one, the one the list was read with.
 *
 * @param state - the period chosen, the one for none, and whether the person is writing
 *
 * @returns the period, none for an empty field
 */
export const shownPeriod = ({
	chosen,
	isEditing,
	whenEmpty,
}: {
	chosen: DateRange;
	isEditing: boolean;
	whenEmpty: DateRange | undefined;
}): DateRange =>
	isEditing || !isSamePeriod(chosen, NO_PERIOD)
		? chosen
		: wholePeriod(whenEmpty);
