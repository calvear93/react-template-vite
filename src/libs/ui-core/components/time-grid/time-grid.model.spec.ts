import { describe, expect, test } from 'vitest';
import { gridSlots } from './time-grid.model.ts';

describe(gridSlots, () => {
	test('lists the times from the start, every interval, up to the end left out', () => {
		expect(gridSlots('08:00', '09:00', 20)).toStrictEqual([
			'08:00',
			'08:20',
			'08:40',
		]);
	});

	test('runs to midnight with 24:00 as its end', () => {
		expect(gridSlots('23:00', '24:00', 30)).toStrictEqual([
			'23:00',
			'23:30',
		]);
	});

	test.each([
		['09:00', '08:00', 20],
		['08:00', '08:00', 20],
		['8:00', '09:00', 20],
		['08:00', '25:00', 20],
	])('has none from %s to %s', (start, end, interval) => {
		expect(gridSlots(start, end, interval)).toStrictEqual([]);
	});

	test('takes an interval of at least one minute', () => {
		expect(gridSlots('08:00', '08:02', 0)).toStrictEqual([
			'08:00',
			'08:01',
		]);
	});
});
