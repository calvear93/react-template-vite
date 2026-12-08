import { describe, expect, test } from 'vitest';
import { twoDigits } from './two-digits.ts';

describe(twoDigits, () => {
	// tests
	test.each([
		[0, '00'],
		[5, '05'],
		[9, '09'],
		[10, '10'],
		[59, '59'],
	])('writes %d as «%s»', (amount, written) => {
		expect(twoDigits(amount)).toBe(written);
	});

	test('cuts nothing of a number that has more digits', () => {
		expect(twoDigits(2026)).toBe('2026');
	});
});
