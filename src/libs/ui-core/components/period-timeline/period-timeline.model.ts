import { addDays, isoDateParts, utcDate } from '../../format/iso-date.ts';
import { byLocale } from '../../format/locale.ts';

const DAY = 86_400_000;

/** A month as an axis names it: «Dec 2026». The dates are UTC midnights. */
const monthFormat = byLocale(
	(locale) =>
		new Intl.DateTimeFormat(locale, {
			month: 'short',
			timeZone: 'UTC',
			year: 'numeric',
		}),
);

/** A day as an axis names it: «Dec 7». */
const dayFormat = byLocale(
	(locale) =>
		new Intl.DateTimeFormat(locale, {
			day: 'numeric',
			month: 'short',
			timeZone: 'UTC',
		}),
);

/** A period on the axis: from `start` to `end`, both days included; without `end` it goes on. */
export interface PeriodSpan {
	start: string;
	end?: string;
}

/** The days an axis shows, both ends included. */
export interface TimelineAxis {
	/** How many days it shows. */
	days: number;
	end: string;
	start: string;
}

/** A tick of the axis: where it is (a share of the axis, 0 to 100) and its name. */
export interface AxisTick {
	date: string;
	label: string;
	left: number;
}

/** A period placed: its row, where it starts and how wide it is (shares of the axis). */
export interface PlacedPeriod<P extends PeriodSpan> {
	/** How many days it lasts; an open one, up to today. */
	days: number;
	/** It has no end. */
	isOpen: boolean;
	/** Its row, from 0: periods that overlap go one under the other. */
	lane: number;
	left: number;
	period: P;
	width: number;
}

const timeOf = (iso: string) => {
	const [year, month, day] = isoDateParts(iso) ?? [1970, 1, 1];

	return utcDate(year, month, day).getTime();
};

/**
 * The days from one date to another.
 *
 * @param from - a YYYY-MM-DD date
 * @param to - another one
 *
 * @returns how many days `to` is after `from` (negative when before)
 */
export const daysBetween = (from: string, to: string) =>
	Math.round((timeOf(to) - timeOf(from)) / DAY);

/**
 * The days an axis shows: from a little before the first start to a little after
 * the last end or today, whichever is later (an open period runs to the end of the
 * axis, so today is always in sight). `from` and `to` set them instead.
 *
 * @param periods - the periods
 * @param today - today, YYYY-MM-DD
 * @param range - the first and the last day to show, when they are given
 *
 * @returns the axis
 */
export const timelineAxis = (
	periods: readonly PeriodSpan[],
	today: string,
	{ from, to }: { from?: string; to?: string } = {},
): TimelineAxis => {
	const dates = periods.flatMap(({ end, start }) => [start, end ?? today]);
	const first = [...dates, today].reduce((a, b) => (b < a ? b : a));
	const last = [...dates, today].reduce((a, b) => (b > a ? b : a));
	// a margin of a twentieth of the span at each side, two days at least
	const margin = Math.max(2, Math.round(daysBetween(first, last) / 20));
	const start = from ?? addDays(first, -margin);
	const end = to ?? addDays(last, margin);

	return { days: daysBetween(start, end) + 1, end, start };
};

/**
 * Where a day starts on an axis.
 *
 * @param date - the day, YYYY-MM-DD
 * @param axis - the axis
 *
 * @returns a share of the axis, 0 to 100 (beyond them when the day is out of it)
 */
export const offsetOf = (date: string, axis: TimelineAxis) =>
	(daysBetween(axis.start, date) / axis.days) * 100;

/**
 * The periods placed on an axis, in the order they start: each in the first row
 * where it overlaps no other (a day shared is an overlap), and cut to the axis.
 *
 * @param periods - the periods
 * @param axis - the axis
 * @param today - today: an open period lasts up to it
 *
 * @returns the periods placed, and how many rows they take
 */
export const placePeriods = <P extends PeriodSpan>(
	periods: readonly P[],
	axis: TimelineAxis,
	today: string,
) => {
	// the last day taken in each row
	const rows: string[] = [];
	const placed = [...periods]
		.sort((a, b) => a.start.localeCompare(b.start))
		.map((period): PlacedPeriod<P> => {
			const isOpen = !period.end;
			const end = period.end ?? axis.end;
			const free = rows.findIndex((last) => last < period.start);
			const lane = free === -1 ? rows.length : free;

			rows[lane] = end;

			const left = Math.max(0, offsetOf(period.start, axis));
			const right = Math.min(100, offsetOf(addDays(end, 1), axis));

			return {
				days: daysBetween(period.start, period.end ?? today) + 1,
				isOpen,
				lane,
				left,
				period,
				width: Math.max(0, right - left),
			};
		});

	return { lanes: Math.max(1, rows.length), placed };
};

/**
 * The ticks of an axis: the first of each month, or each Monday when the axis
 * shows less than two months.
 *
 * @param axis - the axis
 * @param locale - the locale of the labels (default: the current one)
 *
 * @returns the ticks inside it, in order
 */
export const axisTicks = (axis: TimelineAxis, locale?: string): AxisTick[] => {
	const ticks: AxisTick[] = [];
	const [year, month] = isoDateParts(axis.start) ?? [1970, 1, 1];

	if (axis.days >= 62) {
		for (
			let date = utcDate(year, month + 1, 1);
			date.getTime() <= timeOf(axis.end);
			date = utcDate(date.getUTCFullYear(), date.getUTCMonth() + 2, 1)
		) {
			const iso = date.toISOString().slice(0, 10);

			ticks.push({
				date: iso,
				label: monthFormat(locale).format(date),
				left: offsetOf(iso, axis),
			});
		}

		return ticks;
	}

	const weekday = (new Date(timeOf(axis.start)).getUTCDay() + 6) % 7;

	for (
		let date = addDays(axis.start, weekday === 0 ? 0 : 7 - weekday);
		date <= axis.end;
		date = addDays(date, 7)
	)
		ticks.push({
			date,
			label: dayFormat(locale).format(timeOf(date)),
			left: offsetOf(date, axis),
		});

	return ticks;
};
