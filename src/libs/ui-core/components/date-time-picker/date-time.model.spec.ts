import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	displayIsoDateTime,
	draftOf,
	isoDateTimeParts,
	maskPastedDateTime,
	maskTypedDateTime,
	nowIsoDateTime,
	parseTypedDateTime,
} from './date-time.model.ts';

const DATE = '05-11-2026';
const DAY = '2026-11-05';
const TIME = '09:30';
const TYPED = '05-11-2026 09:30';
const VALUE = '2026-11-05T09:30';

inChile();

describe(maskTypedDateTime, () => {
	test.each([
		['', ''],
		['05', '05'],
		['0511', '05-11'],
		['05112026', DATE],
		['051120260', '05-11-2026 0'],
		['051120260930', TYPED],
		['05/11/2026 0930', TYPED],
		['05-11-2026 093', '05-11-2026 09:3'],
		// a typed hour of one digit before its colon gets its zero
		['05-11-2026 9:', '05-11-2026 09'],
		['05-11-2026 9:3', '05-11-2026 09:3'],
		// a trailing space waits for the hour
		['05-11-2026 ', DATE],
		// not a date and a time: left as typed
		['mañana', 'mañana'],
	])('shapes «%s» as «%s»', (typed, shaped) => {
		expect(maskTypedDateTime(typed)).toBe(shaped);
	});

	test('keeps a taken-away digit of the hour in its place', () => {
		// the 9 of «05-11-2026 09:30» deleted: no zero takes the place of the next key
		expect(
			maskTypedDateTime('05-11-2026 0:30', { end: 12, start: 12 }),
		).toBe('05-11-2026 03:0');
	});
});

describe(parseTypedDateTime, () => {
	test.each([
		[TYPED, VALUE],
		['051120260930', VALUE],
		['05-11-2026 9:30', VALUE],
		['31-02-2026 09:30', undefined],
		['05-11-2026 24:00', undefined],
		[DATE, undefined],
		['', undefined],
	])('reads «%s» as %s', (text, value) => {
		expect(parseTypedDateTime(text)).toBe(value);
	});
});

describe(maskPastedDateTime, () => {
	test.each([
		['5/11/2026 9:30', TYPED],
		['2026-11-05T14:30', '05-11-2026 14:30'],
		['2026-11-05 14:30:59', '05-11-2026 14:30'],
		[DATE, DATE],
		['0511', undefined],
		['5/11/2026 25:00', undefined],
	])('takes «%s» pasted whole as «%s»', (text, shaped) => {
		expect(maskPastedDateTime(text)).toBe(shaped);
	});
});

describe(isoDateTimeParts, () => {
	test('splits a date and a time', () => {
		expect(isoDateTimeParts(VALUE)).toStrictEqual({
			date: DAY,
			time: TIME,
		});
	});

	test.each([DAY, '2026-02-30T09:30', '2026-11-05T25:00', undefined])(
		'has none for %s',
		(value) => {
			expect(isoDateTimeParts(value)).toBeUndefined();
		},
	);
});

describe(displayIsoDateTime, () => {
	test('writes it as the field does', () => {
		expect(displayIsoDateTime(VALUE)).toBe(TYPED);
		expect(displayIsoDateTime('')).toBe('');
	});
});

describe(nowIsoDateTime, () => {
	test('is the day and the time in Chile', () => {
		// 15:00 UTC is 12:00 in Santiago in November (summer time)
		expect(nowIsoDateTime(new Date('2026-11-05T15:00:00Z'))).toBe(
			'2026-11-05T12:00',
		);
	});
});

describe(draftOf, () => {
	test.each([
		['', {}],
		['05-11', {}],
		[DATE, { date: DAY }],
		['05-11-2026 09', { date: DAY }],
		[TYPED, { date: DAY, time: TIME }],
		['31-02-2026 09:30', { time: TIME }],
	])('reads the parts of «%s» picked so far', (text, draft) => {
		expect(draftOf(text)).toStrictEqual(draft);
	});
});

describe('a date and a time of other locales', () => {
	test('is typed, written and read as the locale writes a date', () => {
		expect(maskTypedDateTime('112520260930', undefined, 'en-US')).toBe(
			'11/25/2026 09:30',
		);
		expect(displayIsoDateTime('2026-11-25T09:30', 'en-US')).toBe(
			'11/25/2026 09:30',
		);
		expect(parseTypedDateTime('11/25/2026 09:30', 'en-US')).toBe(
			'2026-11-25T09:30',
		);
		expect(maskPastedDateTime('11/25/2026 9:30', 'en-US')).toBe(
			'11/25/2026 09:30',
		);
	});
});
