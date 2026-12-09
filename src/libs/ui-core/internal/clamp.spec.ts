import { describe, expect, test } from 'vitest';
import { clamp } from './clamp.ts';

describe(clamp, () => {
	test.each([
		[5, 0, 10, 5],
		[-1, 0, 10, 0],
		[12, 0, 10, 10],
		[3, -Infinity, Infinity, 3],
		[5, 8, 2, 2],
	])('keeps %d between %d and %d: %d', (value, min, max, kept) => {
		expect(clamp(value, min, max)).toBe(kept);
	});
});
