import { describe, expect, test } from 'vitest';
import { DATE_RANGE_PERIODS } from '../date-range-picker/date-range.model.ts';
import {
	isHalfPeriod,
	NO_PERIOD,
	presetsFrom,
	shownPeriod,
	wholePeriod,
} from './period-filter.model.ts';

const WEEK = { end: '2026-11-30', start: '2026-11-24' };
const MONTH = { end: '2026-11-30', start: '2026-11-01' };

describe('the period of a list', () => {
	// tests
	test.each([
		[{ end: '', start: '2026-12-01' }, true],
		[{ end: '2026-12-10', start: '' }, true],
		[{ end: '2026-12-10', start: null }, true],
		[NO_PERIOD, false],
		[WEEK, false],
	])('knows an address with one end only: %o', (period, isHalf) => {
		expect(isHalfPeriod(period)).toBe(isHalf);
	});

	test('takes half a period as none', () => {
		expect(wholePeriod({ end: '', start: '2026-12-01' })).toStrictEqual(
			NO_PERIOD,
		);
		expect(wholePeriod(undefined)).toStrictEqual(NO_PERIOD);
		expect(wholePeriod(WEEK)).toStrictEqual(WEEK);
	});

	test('counts the frequent periods from the day of the application, or of the browser', () => {
		let day = '';
		const [week] = presetsFrom(
			[{ label: 'Last 7 days', range: DATE_RANGE_PERIODS.last7 }],
			() => day,
		);

		expect(week.range('2027-01-10').end).toBe('2027-01-10');

		day = '2026-11-30';

		expect(week.range('2027-01-10')).toStrictEqual(WEEK);
	});

	test.each([
		{ chosen: NO_PERIOD, isEditing: false, shown: WEEK, whenEmpty: WEEK },
		{
			chosen: NO_PERIOD,
			isEditing: true,
			shown: NO_PERIOD,
			whenEmpty: WEEK,
		},
		{ chosen: MONTH, isEditing: false, shown: MONTH, whenEmpty: WEEK },
		{ chosen: MONTH, isEditing: true, shown: MONTH, whenEmpty: WEEK },
		{
			chosen: NO_PERIOD,
			isEditing: false,
			shown: NO_PERIOD,
			whenEmpty: undefined,
		},
	])(
		'shows $shown for $chosen, writing: $isEditing',
		({ shown, ...state }) => {
			expect(shownPeriod(state)).toStrictEqual(shown);
		},
	);
});
