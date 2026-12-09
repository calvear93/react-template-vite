/*
 * The model of an EventCalendar, with no React in it: what an event takes of the days, the days
 * of a period, the events of each day, the lanes of a week and the hours of its columns.
 * Every moment is a text in local wall time (`YYYY-MM-DD`, `YYYY-MM-DDTHH:mm`): they are
 * compared as texts, and no time zone moves them.
 */

import {
	addDays,
	addMonths,
	isoDateParts,
	spokenDate,
	utcDate,
	weekdayOf,
} from '../../format/iso-date.ts';
import { byLocale } from '../../format/locale.ts';
import { toTime } from '../../format/time.ts';
import { type Tone } from '../../internal/tone.ts';
import { type CalendarDay, monthDays } from '../calendar/calendar.model.ts';
import {
	minutesOf,
	type ScheduleSpan,
} from '../resource-schedule/resource-schedule.model.ts';

/** What an EventCalendar shows: the six weeks of a month, or a week by the hour. */
export type EventCalendarView = 'month' | 'week';

/** What an event needs to be placed: when it starts and, if known, when it ends. */
export interface EventMoments {
	id: string;
	/** `YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm` for a time of the day. */
	start: string;
	/** It takes its days whole, whatever times its moments have. */
	allDay?: boolean;
	/** The last day of an all-day event, or the moment a timed one ends. */
	end?: string;
}

/** An event of the calendar: an appointment, a shift, a medical leave. */
export interface EventCalendarEvent extends EventMoments {
	/** What it is: its text, and the start of its name. */
	title: string;
	/** A line more (the place, the professional), shown where there is room. */
	description?: string;
	/** Its colour, which is never its only sign: the title says what it is. */
	tone?: Tone | 'brand';
}

/** An event and the days it takes. */
export interface EventSpan<E extends EventMoments> {
	event: E;
	/** Its first day, YYYY-MM-DD. */
	firstDay: string;
	/** The minutes of its first day it starts at (0 for an all-day one). */
	from: number;
	/** Whether it takes its days whole. */
	isAllDay: boolean;
	/** All day, or a day long or more: it goes in the all-day row of a week. */
	isLong: boolean;
	/** Its last day, YYYY-MM-DD. */
	lastDay: string;
	/** The minutes of its last day it ends at (1440 for an all-day one). */
	to: number;
}

const DAY_MINUTES = 1440;

/** How long a timed event without an end is drawn: an appointment of half an hour. */
const DEFAULT_MINUTES = 30;

const MOMENT =
	/^(?<date>\d{4}-\d{2}-\d{2})(?:T(?<time>\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?)?$/u;

/**
 * A moment of an event: its day and, when it has a time, its minutes.
 *
 * @example
 * ```ts
 * parseMoment('2026-12-07T09:30'); // { date: '2026-12-07', minutes: 570 }
 * ```
 *
 * @param value - `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm` (seconds are left aside)
 *
 * @returns the day and the minutes since its midnight, or undefined when it is no moment
 */
export const parseMoment = (value: string) => {
	const parts = MOMENT.exec(value)?.groups;

	if (!parts || !isoDateParts(parts.date)) return;

	const minutes = parts.time ? minutesOf(parts.time) : undefined;

	if (parts.time && minutes === undefined) return;

	return { date: parts.date, minutes };
};

/** The span of an event that takes its days whole, to its last one. */
const allDaySpan = <E extends EventMoments>(
	event: E,
	firstDay: string,
	lastDay: string,
): EventSpan<E> | undefined =>
	lastDay < firstDay
		? undefined
		: {
				event,
				firstDay,
				from: 0,
				isAllDay: true,
				isLong: true,
				lastDay,
				to: DAY_MINUTES,
			};

/** The day and the minutes a timed event ends at: at midnight, the end of the day before. */
const endOf = (
	firstDay: string,
	from: number,
	end: { date: string; minutes: number | undefined } | undefined,
) => {
	if (!end) return { lastDay: firstDay, to: from };

	const to = end.minutes ?? DAY_MINUTES;

	return to === 0 && end.date > firstDay
		? { lastDay: addDays(end.date, -1), to: DAY_MINUTES }
		: { lastDay: end.date, to };
};

/** The span of an event with a time: half an hour when it has no end of its own. */
const timedSpan = <E extends EventMoments>(
	event: E,
	firstDay: string,
	from: number,
	end: { date: string; minutes: number | undefined } | undefined,
): EventSpan<E> | undefined => {
	const { lastDay, to } = endOf(firstDay, from, end);
	const isOneDay = lastDay === firstDay;

	if (lastDay < firstDay || (isOneDay && to < from)) return;

	const nextDay = addDays(firstDay, 1);

	return {
		event,
		firstDay,
		from,
		isAllDay: false,
		isLong: lastDay > nextDay || (lastDay === nextDay && to >= from),
		lastDay,
		to:
			isOneDay && to === from
				? Math.min(DAY_MINUTES, from + DEFAULT_MINUTES)
				: to,
	};
};

/**
 * The days an event takes. A day alone (or `allDay`) takes its days whole, `end`
 * being the last of them; a timed one ends at `end`, the day before when that is
 * a midnight, and lasts half an hour without one. An event that ends before it
 * starts, or whose moments are not moments, has no span.
 *
 * @example
 * ```ts
 * spanOf({ id: '1', start: '2026-12-07T20:00', end: '2026-12-08T08:00' });
 * // { firstDay: '2026-12-07', from: 1200, lastDay: '2026-12-08', to: 480, … }
 * ```
 *
 * @param event - the event
 *
 * @returns its span, or undefined when it cannot be placed
 */
export const spanOf = <E extends EventMoments>(
	event: E,
): EventSpan<E> | undefined => {
	const start = parseMoment(event.start);
	const end = event.end ? parseMoment(event.end) : undefined;

	if (!start || (event.end && !end)) return;

	return (event.allDay ?? start.minutes === undefined)
		? allDaySpan(event, start.date, end?.date ?? start.date)
		: timedSpan(event, start.date, start.minutes ?? 0, end);
};

/**
 * The days a view shows around a day: the 42 of the grid of its month (from the
 * first day of the week of its first day, a Monday or a Sunday as the locale has it), or
 * the seven of its week.
 *
 * @param view - `month` or `week`
 * @param date - a day of the period, YYYY-MM-DD
 * @param locale - the locale (default: the current one)
 *
 * @returns the days, in order, each with its date in words
 */
export const periodDays = (
	view: EventCalendarView,
	date: string,
	locale?: string,
): CalendarDay[] => {
	if (view === 'month')
		return monthDays(
			Number(date.slice(0, 4)),
			Number(date.slice(5, 7)),
			locale,
		);

	const first = addDays(date, -weekdayOf(date, locale));

	return Array.from({ length: 7 }, (_, index) => {
		const day = addDays(first, index);

		return {
			date: day,
			day: Number(day.slice(8)),
			spoken: spokenDate(day, locale),
		};
	});
};

/**
 * The period a day is in: its month, or its week from the day a week starts on in the
 * locale.
 *
 * @param view - `month` or `week`
 * @param date - a day of the period, YYYY-MM-DD
 * @param locale - the locale (default: the current one)
 *
 * @returns its first and its last day
 */
export const periodRange = (
	view: EventCalendarView,
	date: string,
	locale?: string,
) => {
	if (view === 'week') {
		const first = addDays(date, -weekdayOf(date, locale));

		return { first, last: addDays(first, 6) };
	}

	const first = `${date.slice(0, 8)}01`;

	return { first, last: addDays(addMonths(first, 1), -1) };
};

/**
 * The same day of another period: a month or a week away.
 *
 * @param view - `month` or `week`
 * @param date - the day, YYYY-MM-DD
 * @param steps - how many periods (negative to go back)
 *
 * @returns the day, kept within its month
 */
export const movePeriod = (
	view: EventCalendarView,
	date: string,
	steps: number,
) => (view === 'month' ? addMonths(date, steps) : addDays(date, steps * 7));

/**
 * Whether the period before or after has a day within the limits.
 *
 * @param view - `month` or `week`
 * @param date - a day of the period shown
 * @param steps - -1 for the period before, 1 for the one after
 * @param limits - the first (`min`) and the last (`max`) day allowed, if any, and the locale (default: the current one)
 *
 * @returns whether the calendar can go there
 */
export const canMove = (
	view: EventCalendarView,
	date: string,
	steps: -1 | 1,
	{ locale, max, min }: { locale?: string; max?: string; min?: string } = {},
) => {
	const { first, last } = periodRange(view, date, locale);

	return steps < 0 ? !min || first > min : !max || last < max;
};

const dayFormat = byLocale(
	(locale) =>
		new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'UTC' }),
);

const dayOfMonthFormat = byLocale(
	(locale) =>
		new Intl.DateTimeFormat(locale, {
			day: 'numeric',
			month: 'long',
			timeZone: 'UTC',
		}),
);

const dayOfYearFormat = byLocale(
	(locale) =>
		new Intl.DateTimeFormat(locale, {
			day: 'numeric',
			month: 'long',
			timeZone: 'UTC',
			year: 'numeric',
		}),
);

const momentOf = (date: string) => {
	const [year, month, day] = isoDateParts(date) ?? [0, 1, 1];

	return utcDate(year, month, day);
};

/**
 * The two ends of a week in words, the first one with only what the second does
 * not say: its day, its month too when the week crosses one, its year when it
 * crosses that. Where the month is written before the day («December 7»), the
 * first one always says its month.
 *
 * @example
 * ```ts
 * weekRangeParts('2026-12-06', 'en-US'); // { from: 'December 6', to: 'December 12, 2026' }
 * weekRangeParts('2026-12-07', 'es-CL'); // { from: '7', to: '13 de diciembre de 2026' }
 * weekRangeParts('2026-11-30', 'es-CL'); // { from: '30 de noviembre', to: '6 de diciembre de 2026' }
 * ```
 *
 * @param first - the first day of the week, YYYY-MM-DD
 * @param locale - the locale (default: the current one)
 *
 * @returns both ends, to put in a sentence («Week of … to …»)
 */
export const weekRangeParts = (first: string, locale?: string) => {
	const last = addDays(first, 6);
	const isOneYear = first.slice(0, 4) === last.slice(0, 4);
	const isOneMonth = first.slice(0, 7) === last.slice(0, 7);
	const kinds = dayOfYearFormat(locale)
		.formatToParts(momentOf(last))
		.map((part) => part.type);
	// a day alone reads as of the month that follows it: only where the day is written first
	const isDayFirst = kinds.indexOf('day') < kinds.indexOf('month');
	const format =
		isOneMonth && isDayFirst
			? dayFormat
			: isOneYear
				? dayOfMonthFormat
				: dayOfYearFormat;

	return {
		from: format(locale).format(momentOf(first)),
		to: dayOfYearFormat(locale).format(momentOf(last)),
	};
};

/** What each key does to the day the keys are on. */
const MOVES: Record<
	string,
	(
		day: string,
		view: EventCalendarView,
		isShifted: boolean,
		locale: string | undefined,
	) => string | undefined
> = {
	ArrowDown: (day, view) => (view === 'month' ? addDays(day, 7) : undefined),
	ArrowLeft: (day) => addDays(day, -1),
	ArrowRight: (day) => addDays(day, 1),
	ArrowUp: (day, view) => (view === 'month' ? addDays(day, -7) : undefined),
	End: (day, _view, _isShifted, locale) =>
		addDays(day, 6 - weekdayOf(day, locale)),
	Home: (day, _view, _isShifted, locale) =>
		addDays(day, -weekdayOf(day, locale)),
	PageDown: (day, view, isShifted) =>
		isShifted
			? addMonths(day, view === 'month' ? 12 : 1)
			: movePeriod(view, day, 1),
	PageUp: (day, view, isShifted) =>
		isShifted
			? addMonths(day, view === 'month' ? -12 : -1)
			: movePeriod(view, day, -1),
};

/**
 * The day a key takes the focus to: the arrows by day (and by week in a month),
 * Home and End to the ends of the week, PageUp and PageDown to the period before
 * and after (with Shift, a year in a month and a month in a week).
 *
 * @param key - the key pressed
 * @param day - the day the keys are on, YYYY-MM-DD
 * @param view - `month` or `week`
 * @param isShifted - whether Shift is held
 * @param locale - the locale (default: the current one)
 *
 * @returns the day to go to, or undefined when the key moves nothing
 */
export const moveDay = (
	key: string,
	day: string,
	view: EventCalendarView,
	isShifted = false,
	locale?: string,
) =>
	Object.hasOwn(MOVES, key)
		? MOVES[key](day, view, isShifted, locale)
		: undefined;

/** The order of the events of a day: the earliest first day, the longest, all day, by time. */
const bySpan = <E extends EventMoments>(a: EventSpan<E>, b: EventSpan<E>) =>
	a.firstDay.localeCompare(b.firstDay) ||
	b.lastDay.localeCompare(a.lastDay) ||
	Number(b.isAllDay) - Number(a.isAllDay) ||
	a.from - b.from ||
	a.to - b.to;

/**
 * The events of each day, in one pass: every event is placed once and put in the
 * days it takes among those asked for, the same span in all of them. A view asks
 * for it when its events or its period change, and each cell only reads its day.
 *
 * @example
 * ```ts
 * const index = indexEvents(events, '2026-11-30', '2027-01-10');
 * index.get('2026-12-07'); // the spans of that day, the longest first, then by time
 * ```
 *
 * @param events - the events
 * @param first - the first day shown, YYYY-MM-DD
 * @param last - the last day shown
 *
 * @returns the spans of each day that has any, in their order
 */
export const indexEvents = <E extends EventMoments>(
	events: readonly E[],
	first: string,
	last: string,
) => {
	const index = new Map<string, EventSpan<E>[]>();
	const spans = events
		.map((event) => spanOf(event))
		.filter(
			(span): span is EventSpan<E> =>
				span !== undefined &&
				span.lastDay >= first &&
				span.firstDay <= last,
		)
		.sort(bySpan);

	for (const span of spans) {
		const until = span.lastDay < last ? span.lastDay : last;
		let day = span.firstDay > first ? span.firstDay : first;

		while (day <= until) {
			const list = index.get(day);

			if (list) list.push(span);
			else index.set(day, [span]);

			day = addDays(day, 1);
		}
	}

	return index;
};

/** The piece of an event in a week: from its first day in it, as long as its days in it. */
export interface WeekSegment<E extends EventMoments> {
	/** The event goes on after the last day of the week. */
	continuesAfter: boolean;
	/** The event started before the first day of the week. */
	continuesBefore: boolean;
	/** Its row among the events of the week, from 0. */
	lane: number;
	/** How many days of the week it takes. */
	length: number;
	span: EventSpan<E>;
}

/** A day of a week laid out. */
export interface WeekDay<E extends EventMoments> {
	date: string;
	/** Every event of the day and its lane, in lane order. */
	entries: { lane: number; span: EventSpan<E> }[];
	/** The segments that start in this day: where their bars are drawn. */
	starts: WeekSegment<E>[];
}

/**
 * The events of a week in lanes: each one in the first lane free in its first
 * day of the week, kept through its days, so a bar of several days is one piece
 * and what starts after it goes under it.
 *
 * @param days - the days of the week, in order
 * @param index - the events of each day (`indexEvents`)
 * @param only - which events to lay out (all of them by default)
 *
 * @returns each day with its events and the segments that start in it, and the lanes used
 */
export const layoutWeek = <E extends EventMoments>(
	days: readonly string[],
	index: ReadonlyMap<string, readonly EventSpan<E>[]>,
	only: (span: EventSpan<E>) => boolean = () => true,
) => {
	const placed = new Map<EventSpan<E>, number>();
	// the column each lane is free again from
	const freeFrom: number[] = [];
	const lastColumn = days.length - 1;
	const week = days.map((date, column): WeekDay<E> => {
		const entries: WeekDay<E>['entries'] = [];
		const starts: WeekSegment<E>[] = [];

		for (const span of index.get(date) ?? []) {
			if (!only(span)) continue;

			let lane = placed.get(span);

			if (lane === undefined) {
				const end =
					span.lastDay >= days[lastColumn]
						? lastColumn
						: days.indexOf(span.lastDay);
				const free = freeFrom.findIndex((from) => from <= column);

				lane = free === -1 ? freeFrom.length : free;
				freeFrom[lane] = end + 1;
				placed.set(span, lane);
				starts.push({
					continuesAfter: span.lastDay > days[lastColumn],
					continuesBefore: span.firstDay < date,
					lane,
					length: end - column + 1,
					span,
				});
			}

			entries.push({ lane, span });
		}

		entries.sort((a, b) => a.lane - b.lane);

		return { date, entries, starts };
	});

	return { days: week, lanes: freeFrom.length };
};

/** The piece of a timed event in a day of the week: a block of its column. */
export interface TimedPiece<E extends EventMoments> extends ScheduleSpan {
	/** The minutes of the day it starts at. */
	from: number;
	span: EventSpan<E>;
	/** The minutes of the day it ends at. */
	to: number;
}

/**
 * The timed events of a week as blocks of its columns: one piece per day, an
 * event that crosses midnight cut at it. The long ones (all day, or a day or
 * more) are left for the all-day row.
 *
 * @param days - the days of the week
 * @param index - the events of each day (`indexEvents`)
 *
 * @returns the pieces, by day
 */
export const weekPieces = <E extends EventMoments>(
	days: readonly string[],
	index: ReadonlyMap<string, readonly EventSpan<E>[]>,
) =>
	days.flatMap((date) =>
		(index.get(date) ?? [])
			.filter((span) => !span.isLong)
			.map((span): TimedPiece<E> => {
				const from = date === span.firstDay ? span.from : 0;
				const to = date === span.lastDay ? span.to : DAY_MINUTES;

				return {
					id: `${span.event.id}|${date}`,
					resourceId: '',
					date,
					end: toTime(Math.trunc(to / 60), to % 60),
					from,
					span,
					start: toTime(Math.trunc(from / 60), from % 60),
					to,
				};
			}),
	);

/**
 * The hours the columns of a week show: those asked for, grown in whole hours
 * to hold every piece, so no event is cut or left out of sight.
 *
 * @param pieces - the timed pieces of the week
 * @param dayStart - the first hour asked for (0 to 23)
 * @param dayEnd - the last (1 to 24)
 *
 * @returns the first and the last hour, at least one apart
 */
export const weekHours = (
	pieces: readonly { from: number; to: number }[],
	dayStart: number,
	dayEnd: number,
) => {
	const start = Math.min(
		Math.max(0, Math.min(23, Math.trunc(dayStart))),
		...pieces.map((piece) => Math.floor(piece.from / 60)),
	);
	const end = Math.max(
		start + 1,
		Math.min(24, Math.trunc(dayEnd)),
		...pieces.map((piece) => Math.ceil(piece.to / 60)),
	);

	return { end, start };
};

/** The texts that say when an event is. */
export interface EventWhenTexts {
	allDay: string;
	range: (from: string, to: string) => string;
	time: (start: string, end: string) => string;
}

const timeOf = (minutes: number) =>
	toTime(Math.trunc(minutes / 60), minutes % 60);

/**
 * When an event is, in words: its day and its times, «all day» for a day
 * taken whole, both ends for one of several days.
 *
 * @example
 * ```ts
 * eventWhen(span, UI_TEXTS_EN.eventCalendar, 'en'); // 'Monday, December 7, 2026, 09:30 – 10:00'
 * ```
 *
 * @param span - the event placed
 * @param texts - how a time range, a range of days and «all day» are written
 * @param locale - the locale (default: the current one)
 *
 * @returns the sentence assistive technology reads after its title
 */
export const eventWhen = <E extends EventMoments>(
	span: EventSpan<E>,
	texts: EventWhenTexts,
	locale?: string,
) => {
	const first = spokenDate(span.firstDay, locale);
	const isOneDay = span.firstDay === span.lastDay;

	if (span.isAllDay)
		return isOneDay
			? `${first}, ${texts.allDay}`
			: texts.range(first, spokenDate(span.lastDay, locale));

	return isOneDay
		? `${first}, ${texts.time(timeOf(span.from), timeOf(span.to))}`
		: texts.range(
				`${first}, ${timeOf(span.from)}`,
				`${spokenDate(span.lastDay, locale)}, ${timeOf(span.to)}`,
			);
};

/**
 * The times of an event as its block shows them: its start and its end.
 *
 * @param span - the event placed
 * @param texts - how a time range is written
 *
 * @returns «09:30 – 10:00», or undefined for an all-day event
 */
export const eventTime = <E extends EventMoments>(
	span: EventSpan<E>,
	texts: Pick<EventWhenTexts, 'time'>,
) =>
	span.isAllDay ? undefined : texts.time(timeOf(span.from), timeOf(span.to));

/** The time an event starts at, as a chip of a month shows it; none for an all-day one. */
export const eventStart = <E extends EventMoments>(span: EventSpan<E>) =>
	span.isAllDay ? undefined : timeOf(span.from);
