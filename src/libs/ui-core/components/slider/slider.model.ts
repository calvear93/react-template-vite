import { clamp } from '../../internal/clamp.ts';

/** A value of a Slider with its name under the track; without `label`, the value written. */
export interface SliderMark {
	value: number;
	label?: string;
}

/** The two ends of a Slider with `range`: where it starts and where it ends. */
export type SliderRangeValue = readonly [start: number, end: number];

/** Where a value sits between the ends of the track, from 0 to 1. */
export const shareOf = (value: number, min: number, max: number) =>
	max > min ? (clamp(value, min, max) - min) / (max - min) : 0;

/** Which end of the track a mark is at, so its name does not go past it. */
export const edgeOf = (share: number) => {
	if (share <= 0) return 'start';
	if (share >= 1) return 'end';

	return 'middle';
};

/**
 * The two ends of a range in order: a range given backwards is the same range.
 *
 * @example
 * ```ts
 * orderedRange([70, 30]); // [30, 70]
 * ```
 *
 * @param range - the two ends, in any order
 *
 * @returns the lower end, then the higher one
 */
export const orderedRange = ([first, second]: SliderRangeValue) =>
	(first <= second ? [first, second] : [second, first]) as SliderRangeValue;

/**
 * A range with one of its ends moved, held back so the ends never cross nor come
 * closer than `minDistance`: the end that moves stops, the other one stays.
 *
 * @example
 * ```ts
 * moveRangeEnd([20, 40], 'start', 60, { min: 0, max: 100, minDistance: 5 }); // [35, 40]
 * ```
 *
 * @param range - the range as it is
 * @param which - the end that moves
 * @param to - where it was moved to
 * @param limits - the scale and the least distance between the ends
 *
 * @returns the range with that end moved as far as it may go
 */
export const moveRangeEnd = (
	[start, end]: SliderRangeValue,
	which: 'end' | 'start',
	to: number,
	{
		max,
		min,
		minDistance,
	}: { max: number; min: number; minDistance: number },
): SliderRangeValue => {
	const distance = Math.max(0, minDistance);

	return which === 'start'
		? [Math.max(min, Math.min(to, end - distance)), end]
		: [start, Math.min(max, Math.max(to, start + distance))];
};
