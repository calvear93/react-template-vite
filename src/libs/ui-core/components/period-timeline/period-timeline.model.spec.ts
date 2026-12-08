import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	axisTicks,
	daysBetween,
	offsetOf,
	placePeriods,
	timelineAxis,
} from './period-timeline.model.ts';

inChile();

const TODAY = '2026-12-07';
const OCT_1 = '2026-10-01';
const OCT_10 = '2026-10-10';
const DEC_1 = '2026-12-01';
const PERIODS = [
	{ id: 'b', end: '2026-10-20', start: OCT_10 },
	{ id: 'a', end: '2026-10-15', start: OCT_1 },
	{ id: 'c', start: '2026-10-16' },
];

describe(daysBetween, () => {
	test.each([
		[OCT_1, OCT_1, 0],
		[OCT_1, '2026-10-15', 14],
		['2026-12-31', '2027-01-01', 1],
		['2026-03-01', '2026-02-28', -1],
	])('from %s to %s: %i', (from, to, days) => {
		expect(daysBetween(from, to)).toBe(days);
	});
});

describe(timelineAxis, () => {
	test('goes from a little before the first start to a little after today', () => {
		expect(timelineAxis(PERIODS, TODAY)).toStrictEqual({
			days: 74,
			end: '2026-12-10',
			start: '2026-09-28',
		});
	});

	test('reaches the last end when it is after today', () => {
		expect(
			timelineAxis([{ end: '2027-01-31', start: DEC_1 }], TODAY).end,
		).toBe('2027-02-03');
	});

	test('takes the days given', () => {
		expect(
			timelineAxis(PERIODS, TODAY, {
				from: OCT_1,
				to: '2026-10-31',
			}),
		).toStrictEqual({ days: 31, end: '2026-10-31', start: OCT_1 });
	});

	test('shows today, with its margin, without periods', () => {
		expect(timelineAxis([], TODAY)).toStrictEqual({
			days: 5,
			end: '2026-12-09',
			start: '2026-12-05',
		});
	});
});

describe(placePeriods, () => {
	const axis = timelineAxis(PERIODS, TODAY);
	const { lanes, placed } = placePeriods(PERIODS, axis, TODAY);

	test('orders them by their start', () => {
		expect(placed.map(({ period }) => period.id)).toStrictEqual([
			'a',
			'b',
			'c',
		]);
	});

	test('puts one that overlaps in the next row, and one that does not back in the first', () => {
		expect(placed.map(({ lane }) => lane)).toStrictEqual([0, 1, 0]);
		expect(lanes).toBe(2);
	});

	test('places each from its first day to the end of its last', () => {
		const [first] = placed;

		expect(first.left).toBeCloseTo((3 / 74) * 100);
		expect(first.width).toBeCloseTo((15 / 74) * 100);
		expect(first.days).toBe(15);
		expect(first.isOpen).toBe(false);
	});

	test('runs an open one to the end of the axis, its days counted up to today', () => {
		const open = placed[2];

		expect(open.isOpen).toBe(true);
		expect(open.left + open.width).toBeCloseTo(100);
		expect(open.days).toBe(53);
	});

	test('takes a day shared as an overlap', () => {
		const shared = placePeriods(
			[
				{ end: OCT_10, start: OCT_1 },
				{ end: '2026-10-20', start: OCT_10 },
			],
			axis,
			TODAY,
		);

		expect(shared.placed.map(({ lane }) => lane)).toStrictEqual([0, 1]);
	});

	test('cuts what is out of the axis', () => {
		const cut = placePeriods(
			[{ end: '2026-10-05', start: '2026-09-01' }],
			axis,
			TODAY,
		).placed[0];

		expect(cut.left).toBe(0);
		expect(cut.width).toBeCloseTo((8 / 74) * 100);
	});

	test('takes one row without periods', () => {
		expect(placePeriods([], axis, TODAY)).toStrictEqual({
			lanes: 1,
			placed: [],
		});
	});
});

describe(offsetOf, () => {
	test('is a share of the axis', () => {
		const axis = { days: 10, end: '2026-12-10', start: DEC_1 };

		expect(offsetOf(DEC_1, axis)).toBe(0);
		expect(offsetOf('2026-12-06', axis)).toBe(50);
	});
});

describe(axisTicks, () => {
	test('marks the first of each month on a long axis', () => {
		expect(
			axisTicks(timelineAxis(PERIODS, TODAY)).map(({ date, label }) => [
				date,
				label,
			]),
		).toStrictEqual([
			[OCT_1, 'oct 2026'],
			['2026-11-01', 'nov 2026'],
			[DEC_1, 'dic 2026'],
		]);
	});

	test('marks each Monday on a short axis', () => {
		expect(
			axisTicks({ days: 20, end: '2026-12-20', start: DEC_1 }).map(
				({ label }) => label,
			),
		).toStrictEqual(['7 dic', '14 dic']);
	});

	test('starts on a Monday that opens the axis', () => {
		expect(
			axisTicks({ days: 8, end: '2026-12-14', start: '2026-12-07' })[0],
		).toStrictEqual({ date: '2026-12-07', label: '7 dic', left: 0 });
	});
});
