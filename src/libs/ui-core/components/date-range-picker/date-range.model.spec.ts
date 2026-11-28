import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	calendarRangeOf,
	DATE_RANGE_PERIODS,
	displayRange,
	fromInterval,
	maskPastedRange,
	maskTypedRange,
	readRange,
	toInterval,
} from './date-range.model.ts';

const NONE = { required: false };
const WHOLE = '01-11-2026 – 30-11-2026';
const INTERVAL = '2026-11-01/2026-11-30';
const FIRST = '2026-11-01';
const NOVEMBER = { end: '2026-11-30', start: FIRST };

inChile();

describe('date range model', () => {
	test.each([
		['', ''],
		['0111', '01-11'],
		['01112026', '01-11-2026'],
		['011120263011', '01-11-2026 – 30-11'],
		['01-11-2026 – 30112026', WHOLE],
		['abc', 'abc'],
	])('masks «%s» as «%s»', (typed, masked) => {
		expect(maskTypedRange(typed)).toBe(masked);
	});

	test.each([
		['1/11/2026 al 30/11/2026', WHOLE],
		['01-11-2026 - 30-11-2026', WHOLE],
		['01-11-2026–30-11-2026', WHOLE],
		[INTERVAL, WHOLE],
		['1/11/2026 hasta 3/12/2026', '01-11-2026 – 03-12-2026'],
		['01-11-2026', undefined],
		['01112026 30112026', undefined],
		['hoy – mañana', undefined],
	])('reads «%s» pasted as «%s»', (pasted, masked) => {
		expect(maskPastedRange(pasted)).toBe(masked);
	});

	test.each([
		['', NONE, { value: '' }],
		['', { required: true }, { problem: 'required', value: '' }],
		['01-11-2026', NONE, { problem: 'incomplete', value: '' }],
		['01-11', NONE, { problem: 'invalid', value: '' }],
		['31-02-2026 – 30-11-2026', NONE, { problem: 'invalid', value: '' }],
		['30-11-2026 – 01-11-2026', NONE, { problem: 'order', value: '' }],
		[
			WHOLE,
			{ min: '2026-11-03', required: false },
			{ problem: 'min', value: '' },
		],
		[
			WHOLE,
			{ max: '2026-11-20', required: false },
			{ problem: 'max', value: '' },
		],
		[
			WHOLE,
			{ max: '2026-11-30', min: FIRST, required: true },
			{ value: INTERVAL },
		],
		['05-11-2026 – 05-11-2026', NONE, { value: '2026-11-05/2026-11-05' }],
	])('reads «%s» with %o as %o', (text, limits, read) => {
		expect(readRange(text, limits)).toStrictEqual(read);
	});

	test.each([
		[NOVEMBER, INTERVAL],
		[{ end: '', start: FIRST }, ''],
	])('writes %o as the interval «%s»', (range, interval) => {
		expect(toInterval(range)).toBe(interval);
	});

	test.each([
		[INTERVAL, NOVEMBER],
		['', { end: '', start: '' }],
		[undefined, { end: '', start: '' }],
	])('reads the interval «%s» as %o', (interval, range) => {
		expect(fromInterval(interval)).toStrictEqual(range);
	});

	test.each([
		[INTERVAL, WHOLE],
		['', ''],
	])('shows the interval «%s» as «%s»', (interval, text) => {
		expect(displayRange(interval)).toBe(text);
	});

	test.each([
		['', { end: '', start: '' }],
		['01-11-2026', { end: '', start: FIRST }],
		[WHOLE, { end: '2026-11-30', start: FIRST }],
		['30-11-2026 – 01-11-2026', { end: '', start: '2026-11-30' }],
		['31-02-2026 – 30-11-2026', { end: '', start: '' }],
	])('shows «%s» in the calendar as %o', (text, range) => {
		expect(calendarRangeOf(text)).toStrictEqual(range);
	});

	test('offers the usual periods from today', () => {
		expect(
			Object.fromEntries(
				Object.entries(DATE_RANGE_PERIODS).map(([period, range]) => [
					period,
					range('2026-03-05'),
				]),
			),
		).toStrictEqual({
			last7: { end: '2026-03-05', start: '2026-02-27' },
			last30: { end: '2026-03-05', start: '2026-02-04' },
			lastMonth: { end: '2026-02-28', start: '2026-02-01' },
			thisMonth: { end: '2026-03-05', start: '2026-03-01' },
		});
	});
});

describe('a period of other locales', () => {
	test.each([
		{ locale: 'en-US', shown: '11/01/2026 – 11/30/2026' },
		{ locale: 'de-DE', shown: '01.11.2026 – 30.11.2026' },
	])('is written and read as $locale does', ({ locale, shown }) => {
		expect(displayRange('2026-11-01/2026-11-30', locale)).toBe(shown);
		expect(readRange(shown, { required: false }, locale)).toStrictEqual({
			value: '2026-11-01/2026-11-30',
		});
		expect(maskPastedRange('11/1/2026 to 11/30/2026', 'en-US')).toBe(
			'11/01/2026 – 11/30/2026',
		);
	});
});
