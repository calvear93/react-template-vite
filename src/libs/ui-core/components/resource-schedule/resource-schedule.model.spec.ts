import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	columnKey,
	hourLines,
	layoutBlocks,
	minutesOf,
	nowMark,
	scheduleDays,
} from './resource-schedule.model.ts';

inChile();

const DAY = '2026-12-07';
const ROOM = 'p1';

const block = (id: string, start: string, end: string, resourceId = ROOM) => ({
	id,
	resourceId,
	date: DAY,
	end,
	start,
});

describe(minutesOf, () => {
	test.each([
		['00:00', 0],
		['08:30', 510],
		['24:00', 1440],
		['8:30', undefined],
	])('%s is %s', (time, minutes) => {
		expect(minutesOf(time)).toBe(minutes);
	});
});

describe(scheduleDays, () => {
	test('is the day given in the day view', () => {
		expect(scheduleDays(DAY, 'day')).toStrictEqual([DAY]);
	});

	test('is the week of the day, from its Monday', () => {
		expect(scheduleDays('2026-12-10', 'week', 5)).toStrictEqual([
			'2026-12-07',
			'2026-12-08',
			'2026-12-09',
			'2026-12-10',
			'2026-12-11',
		]);
		expect(scheduleDays('2026-12-13', 'week')).toHaveLength(7);
		expect(scheduleDays('2026-12-13', 'week')[0]).toBe('2026-12-07');
	});
});

describe(hourLines, () => {
	test('marks every step, the end included', () => {
		expect(hourLines('08:00', '10:00', 60)).toStrictEqual([
			{ time: '08:00', top: 0 },
			{ time: '09:00', top: 50 },
			{ time: '10:00', top: 100 },
		]);
	});

	test('writes midnight at the end of the day as 00:00, and takes a step of five at least', () => {
		expect(hourLines('23:00', '24:00', 60).at(-1)).toStrictEqual({
			time: '00:00',
			top: 100,
		});
		expect(hourLines('08:00', '08:10', 1)).toHaveLength(3);
	});
});

describe('hours that are not times', () => {
	test('are the whole day', () => {
		expect(hourLines('x', 'y', 60)).toHaveLength(25);
		expect(
			layoutBlocks([block('a', '00:00', '06:00')], 'x', 'y').get(
				columnKey(DAY, ROOM),
			)?.[0].height,
		).toBe(25);
		expect(
			nowMark(Date.parse('2026-12-07T13:30:00Z'), [DAY], 'x', 'y')?.top,
		).toBeCloseTo(43.75);
	});
});

describe(layoutBlocks, () => {
	test('places a block by its times, in its column', () => {
		const columns = layoutBlocks(
			[block('a', '09:00', '10:30')],
			'08:00',
			'12:00',
		);
		const [placed] = columns.get(columnKey(DAY, ROOM)) ?? [];

		expect(placed.top).toBe(25);
		expect(placed.height).toBe(37.5);
		expect(placed.lanes).toBe(1);
	});

	test('shares the width among the blocks that overlap', () => {
		const column =
			layoutBlocks(
				[
					block('c', '10:00', '11:00'),
					block('a', '08:00', '10:00'),
					block('b', '09:00', '10:30'),
					block('d', '11:00', '12:00'),
				],
				'08:00',
				'12:00',
			).get(columnKey(DAY, ROOM)) ?? [];

		expect(
			column.map(({ block: { id }, lane, lanes }) => [id, lane, lanes]),
		).toStrictEqual([
			// a and b overlap; c overlaps b, in the lane a left free
			['a', 0, 2],
			['b', 1, 2],
			['c', 0, 2],
			// d starts when all of them ended: a group of its own
			['d', 0, 1],
		]);
	});

	test('keeps the columns apart', () => {
		const columns = layoutBlocks(
			[block('a', '08:00', '09:00'), block('b', '08:00', '09:00', 'p2')],
			'08:00',
			'12:00',
		);

		expect(columns.get(columnKey(DAY, ROOM))?.[0].lanes).toBe(1);
		expect(columns.get(columnKey(DAY, 'p2'))?.[0].lanes).toBe(1);
	});

	test('cuts what is out of the hours, and leaves out what is not in them', () => {
		const column =
			layoutBlocks(
				[
					block('early', '07:00', '09:00'),
					block('out', '13:00', '14:00'),
					block('wrong', '10:00', '09:00'),
					block('bad', 'x', '09:00'),
				],
				'08:00',
				'12:00',
			).get(columnKey(DAY, ROOM)) ?? [];

		expect(column.map(({ block: { id } }) => id)).toStrictEqual(['early']);
		expect(column[0].top).toBe(0);
		expect(column[0].height).toBe(25);
	});
});

describe(nowMark, () => {
	// 10:30 in Chile, summer time (UTC-3)
	const now = Date.parse('2026-12-07T13:30:00Z');

	test('is on today, as far down as the time', () => {
		expect(nowMark(now, [DAY], '08:00', '12:00')).toStrictEqual({
			date: DAY,
			time: '10:30',
			top: 62.5,
		});
	});

	test('is nowhere when today or the time is not shown', () => {
		expect(nowMark(now, ['2026-12-08'], '08:00', '12:00')).toBeUndefined();
		expect(nowMark(now, [DAY], '12:00', '18:00')).toBeUndefined();
	});
});
