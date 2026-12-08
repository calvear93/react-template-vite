import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { formatCountdown, secondsLeft } from './countdown.model.ts';

inChile();

describe(formatCountdown, () => {
	// tests
	test.each([
		[0, '0:00'],
		[5, '0:05'],
		[42, '0:42'],
		[60, '1:00'],
		[599, '9:59'],
		[3600, '1:00:00'],
		[3900, '1:05:00'],
		[-3, '0:00'],
		[41.2, '0:42'],
	])('writes %s seconds as %s', (seconds, clock) => {
		expect(formatCountdown(seconds)).toBe(clock);
	});
});

describe(secondsLeft, () => {
	// tests
	test('counts a part of a second as a whole one', () => {
		expect(secondsLeft(10_000, 9001)).toBe(1);
		expect(secondsLeft(10_000, 0)).toBe(10);
	});

	test('is zero once the moment passed', () => {
		expect(secondsLeft(10_000, 10_000)).toBe(0);
		expect(secondsLeft(10_000, 12_000)).toBe(0);
	});
});
