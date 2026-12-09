import { describe, expect, test } from 'vitest';
import { edgeOf, moveRangeEnd, orderedRange, shareOf } from './slider.model.ts';

const LIMITS = { max: 100, min: 0, minDistance: 0 };

describe('slider.model', () => {
	// tests
	test('places a value between the ends of its scale', () => {
		expect(shareOf(5, 0, 10)).toBe(0.5);
		expect(shareOf(-3, 0, 10)).toBe(0);
		expect(shareOf(30, 0, 10)).toBe(1);
		expect(shareOf(3, 3, 3)).toBe(0);
	});

	test('tells the ends of the track from its middle', () => {
		expect(edgeOf(0)).toBe('start');
		expect(edgeOf(0.4)).toBe('middle');
		expect(edgeOf(1)).toBe('end');
	});

	test('puts a range in order', () => {
		expect(orderedRange([70, 30])).toStrictEqual([30, 70]);
		expect(orderedRange([30, 70])).toStrictEqual([30, 70]);
	});

	test('moves one end and leaves the other', () => {
		expect(moveRangeEnd([20, 40], 'start', 30, LIMITS)).toStrictEqual([
			30, 40,
		]);
		expect(moveRangeEnd([20, 40], 'end', 90, LIMITS)).toStrictEqual([
			20, 90,
		]);
	});

	test('stops an end at the other one, or at the distance asked', () => {
		expect(moveRangeEnd([20, 40], 'start', 60, LIMITS)).toStrictEqual([
			40, 40,
		]);
		expect(
			moveRangeEnd([20, 40], 'end', 0, { ...LIMITS, minDistance: 5 }),
		).toStrictEqual([20, 25]);
		expect(
			moveRangeEnd([20, 40], 'start', 60, { ...LIMITS, minDistance: -3 }),
		).toStrictEqual([40, 40]);
	});

	test('keeps an end inside the scale when the distance does not fit', () => {
		expect(
			moveRangeEnd([0, 3], 'start', 2, { ...LIMITS, minDistance: 5 }),
		).toStrictEqual([0, 3]);
		expect(
			moveRangeEnd([98, 100], 'end', 99, { ...LIMITS, minDistance: 5 }),
		).toStrictEqual([98, 100]);
	});
});
