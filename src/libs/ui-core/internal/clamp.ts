/**
 * A number kept between two limits: the nearest limit when it is outside them.
 * When the limits cross, the upper one wins.
 *
 * @example
 * ```ts
 * clamp(12, 0, 10); // 10
 * ```
 *
 * @param value - the number
 * @param min - the lowest it can be
 * @param max - the highest it can be
 *
 * @returns the number, within the limits
 */
export const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max);
