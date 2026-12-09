import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	canMove,
	type EventMoments,
	eventWhen,
	indexEvents,
	layoutWeek,
	moveDay,
	movePeriod,
	parseMoment,
	periodDays,
	periodRange,
	spanOf,
	weekHours,
	weekPieces,
	weekRangeParts,
} from './event-calendar.model.ts';

inChile();

// the week of Monday the 7th of December of 2026
const MONDAY = '2026-12-07';
const TUESDAY = '2026-12-08';
const WEDNESDAY = '2026-12-09';
const FRIDAY = '2026-12-11';
const MONDAY_NIGHT = '2026-12-07T20:00';
const MONDAY_MORNING = '2026-12-07T09:30';

const TEXTS = {
	allDay: 'todo el día',
	range: (from: string, to: string) => `${from} – ${to}`,
	time: (start: string, end: string) => `${start} – ${end}`,
};

const event = (
	id: string,
	start: string,
	end?: string,
	allDay?: boolean,
): EventMoments => ({ id, allDay, end, start });

// the week of Monday the 7th of December of 2026
const WEEK = periodDays('week', WEDNESDAY, 'es-CL').map((day) => day.date);

describe('event-calendar.model', () => {
	describe(parseMoment, () => {
		test('reads a day, and a day with its time', () => {
			expect(parseMoment(MONDAY)).toStrictEqual({
				date: MONDAY,
				minutes: undefined,
			});
			expect(parseMoment(MONDAY_MORNING)).toStrictEqual({
				date: MONDAY,
				minutes: 570,
			});
			expect(parseMoment('2026-12-07T09:30:15')?.minutes).toBe(570);
		});

		test('has nothing for a text that is no date or no time', () => {
			expect(parseMoment('2026-02-30')).toBeUndefined();
			expect(parseMoment('2026-12-07T25:00')).toBeUndefined();
			expect(parseMoment('mañana')).toBeUndefined();
		});
	});

	describe(spanOf, () => {
		test('a timed event keeps its minutes, in one day', () => {
			expect(
				spanOf(event('a', MONDAY_MORNING, '2026-12-07T10:15')),
			).toMatchObject({
				firstDay: MONDAY,
				from: 570,
				isAllDay: false,
				isLong: false,
				lastDay: MONDAY,
				to: 615,
			});
		});

		test('without an end it lasts half an hour, also when the end is its start', () => {
			expect(spanOf(event('a', MONDAY_MORNING))?.to).toBe(600);
			expect(spanOf(event('a', MONDAY_MORNING, MONDAY_MORNING))?.to).toBe(
				600,
			);
			expect(spanOf(event('a', '2026-12-07T23:50'))?.to).toBe(1440);
		});

		test('a day alone is an all-day event, its end the last day it takes', () => {
			expect(spanOf(event('a', MONDAY, FRIDAY))).toMatchObject({
				firstDay: MONDAY,
				isAllDay: true,
				isLong: true,
				lastDay: FRIDAY,
			});
			expect(spanOf(event('a', MONDAY))?.lastDay).toBe(MONDAY);
		});

		test('allDay leaves the times of its moments aside', () => {
			expect(
				spanOf(
					event('a', '2026-12-07T09:00', '2026-12-08T18:00', true),
				),
			).toMatchObject({ from: 0, isAllDay: true, to: 1440 });
		});

		test('an end at midnight ends the day before', () => {
			expect(
				spanOf(event('a', MONDAY_NIGHT, '2026-12-08T00:00')),
			).toMatchObject({ isLong: false, lastDay: MONDAY, to: 1440 });
		});

		test('a night shift crosses midnight without being a long event; a day or more is one', () => {
			expect(
				spanOf(event('a', MONDAY_NIGHT, '2026-12-08T08:00'))?.isLong,
			).toBe(false);
			expect(
				spanOf(event('a', '2026-12-07T08:00', '2026-12-08T08:00'))
					?.isLong,
			).toBe(true);
			expect(
				spanOf(event('a', MONDAY_NIGHT, '2026-12-09T08:00'))?.isLong,
			).toBe(true);
		});

		test('leaves out what ends before it starts or is no date', () => {
			expect(
				spanOf(event('a', '2026-12-07T10:00', '2026-12-07T09:00')),
			).toBeUndefined();
			expect(spanOf(event('a', MONDAY, '2026-12-06'))).toBeUndefined();
			expect(spanOf(event('a', 'x'))).toBeUndefined();
			expect(spanOf(event('a', MONDAY, 'x'))).toBeUndefined();
		});
	});

	describe('the period', () => {
		test('a month is the 42 days of its grid, a week its seven from Monday', () => {
			const month = periodDays('month', TUESDAY);

			expect(month).toHaveLength(42);
			expect(month[0].date).toBe('2026-11-30');
			expect(WEEK).toStrictEqual([
				MONDAY,
				TUESDAY,
				WEDNESDAY,
				'2026-12-10',
				FRIDAY,
				'2026-12-12',
				'2026-12-13',
			]);
			expect(periodDays('week', WEDNESDAY)[0].spoken).toBe(
				'lunes, 7 de diciembre de 2026',
			);
		});

		test('its range is the month itself, or the week', () => {
			expect(periodRange('month', TUESDAY)).toStrictEqual({
				first: '2026-12-01',
				last: '2026-12-31',
			});
			expect(periodRange('week', WEDNESDAY)).toStrictEqual({
				first: MONDAY,
				last: '2026-12-13',
			});
		});

		test('moves by a month or by a week', () => {
			expect(movePeriod('month', '2026-12-31', -1)).toBe('2026-11-30');
			expect(movePeriod('week', TUESDAY, 1)).toBe('2026-12-15');
		});

		test('can move while the next period has a day within the limits', () => {
			expect(canMove('month', TUESDAY, -1, { min: '2026-12-01' })).toBe(
				false,
			);
			expect(canMove('month', TUESDAY, -1, { min: '2026-11-30' })).toBe(
				true,
			);
			expect(canMove('week', TUESDAY, 1, { max: '2026-12-13' })).toBe(
				false,
			);
			expect(canMove('week', TUESDAY, 1, { max: '2026-12-14' })).toBe(
				true,
			);
			expect(canMove('week', TUESDAY, 1)).toBe(true);
		});

		test('a week says as much of its first day as differs from its last', () => {
			expect(weekRangeParts(MONDAY)).toStrictEqual({
				from: '7',
				to: '13 de diciembre de 2026',
			});
			expect(weekRangeParts('2026-11-30')).toStrictEqual({
				from: '30 de noviembre',
				to: '6 de diciembre de 2026',
			});
			expect(weekRangeParts('2026-12-28')).toStrictEqual({
				from: '28 de diciembre de 2026',
				to: '3 de enero de 2027',
			});
			// the month first: a day alone would read as of no month
			expect(weekRangeParts('2026-12-06', 'en-US')).toStrictEqual({
				from: 'December 6',
				to: 'December 12, 2026',
			});
		});
	});

	describe(moveDay, () => {
		test('the arrows move by day and, in a month, by week', () => {
			expect(moveDay('ArrowRight', TUESDAY, 'month')).toBe(WEDNESDAY);
			expect(moveDay('ArrowLeft', TUESDAY, 'week')).toBe(MONDAY);
			expect(moveDay('ArrowDown', TUESDAY, 'month')).toBe('2026-12-15');
			expect(moveDay('ArrowUp', TUESDAY, 'month')).toBe('2026-12-01');
			expect(moveDay('ArrowDown', TUESDAY, 'week')).toBeUndefined();
		});

		test('Home and End go to the ends of the week', () => {
			expect(moveDay('Home', WEDNESDAY, 'month')).toBe(MONDAY);
			expect(moveDay('End', WEDNESDAY, 'week')).toBe('2026-12-13');
		});

		test('PageUp and PageDown change the period; with Shift, a longer one', () => {
			expect(moveDay('PageDown', TUESDAY, 'month')).toBe('2027-01-08');
			expect(moveDay('PageUp', TUESDAY, 'month', true)).toBe(
				'2025-12-08',
			);
			expect(moveDay('PageDown', TUESDAY, 'week')).toBe('2026-12-15');
			expect(moveDay('PageUp', TUESDAY, 'week', true)).toBe('2026-11-08');
			expect(moveDay('a', TUESDAY, 'month')).toBeUndefined();
		});
	});

	describe(indexEvents, () => {
		const events = [
			event('late', '2026-12-08T15:00', '2026-12-08T16:00'),
			event('early', '2026-12-08T09:00', '2026-12-08T09:30'),
			event('leave', TUESDAY, '2026-12-10'),
			event('holiday', TUESDAY),
			event('before', '2026-12-01T09:00'),
			event('broken', 'x'),
			event('long', '2026-11-20', MONDAY),
		];
		const index = indexEvents(events, WEEK[0], WEEK[6]);
		const ids = (day: string) =>
			(index.get(day) ?? []).map((span) => span.event.id);

		test('puts each event in every day it takes, within the days asked', () => {
			expect(ids(MONDAY)).toStrictEqual(['long']);
			expect(ids(WEDNESDAY)).toStrictEqual(['leave']);
			expect(index.has(FRIDAY)).toBe(false);
			expect(index.has('2026-12-01')).toBe(false);
			expect(index.has('2026-11-20')).toBe(false);
		});

		test('orders a day: the longest first, the all-day ones, then by time', () => {
			expect(ids(TUESDAY)).toStrictEqual([
				'leave',
				'holiday',
				'early',
				'late',
			]);
		});

		test('shares one span between the days of an event', () => {
			expect(index.get(TUESDAY)?.[0]).toBe(index.get('2026-12-10')?.[0]);
		});
	});

	describe(layoutWeek, () => {
		const index = indexEvents(
			[
				event('long', '2026-11-20', TUESDAY),
				event('leave', TUESDAY, '2026-12-20'),
				event('control', '2026-12-08T09:00'),
				event('shift', '2026-12-09T08:00', '2026-12-09T20:00'),
			],
			WEEK[0],
			WEEK[6],
		);
		const week = layoutWeek(WEEK, index);

		test('a segment starts in its first day of the week, as long as its days in it', () => {
			expect(week.days[0].starts).toMatchObject([
				{
					continuesAfter: false,
					continuesBefore: true,
					lane: 0,
					length: 2,
				},
			]);
			expect(week.days[1].starts).toMatchObject([
				{
					continuesAfter: true,
					continuesBefore: false,
					lane: 1,
					length: 6,
				},
				{ lane: 2, length: 1 },
			]);
		});

		test('takes the first lane free, and counts the lanes of the week', () => {
			// the lane the first bar left on Tuesday
			expect(week.days[2].starts).toMatchObject([{ lane: 0 }]);
			expect(week.lanes).toBe(3);
		});

		test('gives every day its events with their lanes, in lane order', () => {
			expect(
				week.days[1].entries.map(({ lane, span }) => [
					span.event.id,
					lane,
				]),
			).toStrictEqual([
				['long', 0],
				['leave', 1],
				['control', 2],
			]);
			expect(week.days[5].entries).toHaveLength(1);
		});

		test('lays out only the events asked for', () => {
			const long = layoutWeek(WEEK, index, (span) => span.isLong);

			expect(long.lanes).toBe(2);
			expect(long.days[2].starts).toHaveLength(0);
		});
	});

	describe('the hours of a week', () => {
		const index = indexEvents(
			[
				event('night', MONDAY_NIGHT, '2026-12-08T06:30'),
				event('control', '2026-12-09T09:00', '2026-12-09T09:30'),
				event('leave', TUESDAY, '2026-12-10'),
			],
			WEEK[0],
			WEEK[6],
		);
		const pieces = weekPieces(WEEK, index);

		test('cuts at midnight what crosses it, and leaves the long events out', () => {
			expect(
				pieces.map(({ date, end, start }) => [date, start, end]),
			).toStrictEqual([
				[MONDAY, '20:00', '24:00'],
				[TUESDAY, '00:00', '06:30'],
				[WEDNESDAY, '09:00', '09:30'],
			]);
			expect(pieces[0].id).not.toBe(pieces[1].id);
		});

		test('grow to hold every piece, in whole hours', () => {
			expect(weekHours(pieces, 8, 20)).toStrictEqual({
				end: 24,
				start: 0,
			});
			expect(weekHours(pieces.slice(2), 8, 20)).toStrictEqual({
				end: 20,
				start: 8,
			});
			expect(weekHours(pieces.slice(1, 2), 8, 20)).toStrictEqual({
				end: 20,
				start: 0,
			});
		});

		test('keep at least an hour, within the day', () => {
			expect(weekHours([], 30, 2)).toStrictEqual({ end: 24, start: 23 });
			expect(weekHours([], -3, 0)).toStrictEqual({ end: 1, start: 0 });
		});
	});

	describe(eventWhen, () => {
		const when = (start: string, end?: string) => {
			const span = spanOf(event('a', start, end));

			return span && eventWhen(span, TEXTS);
		};

		test('says the day and the times of a timed event', () => {
			expect(when(MONDAY_MORNING, '2026-12-07T10:00')).toBe(
				'lunes, 7 de diciembre de 2026, 09:30 – 10:00',
			);
		});

		test('says an all-day event is one, and the days of a longer one', () => {
			expect(when(TUESDAY)).toBe(
				'martes, 8 de diciembre de 2026, todo el día',
			);
			expect(when(MONDAY, FRIDAY)).toBe(
				'lunes, 7 de diciembre de 2026 – viernes, 11 de diciembre de 2026',
			);
		});

		test('says both moments of a timed event of several days', () => {
			expect(when(MONDAY_NIGHT, '2026-12-08T08:00')).toBe(
				'lunes, 7 de diciembre de 2026, 20:00 – martes, 8 de diciembre de 2026, 08:00',
			);
			expect(when(MONDAY_NIGHT, '2026-12-08T00:00')).toBe(
				'lunes, 7 de diciembre de 2026, 20:00 – 24:00',
			);
		});
	});
});
