import { twoDigits } from '../../internal/two-digits.ts';

/** Where a session is: in use, warned that it will end, or ended by inactivity. */
export type IdlePhase = 'active' | 'expired' | 'warning';

/**
 * The phase of a session, from the time left before it ends.
 *
 * @param left - milliseconds left before it ends
 * @param warnBefore - how long before the end the warning shows, in milliseconds
 *
 * @returns the phase
 */
export const idlePhaseOf = (left: number, warnBefore: number): IdlePhase => {
	if (left <= 0) return 'expired';

	return left <= warnBefore ? 'warning' : 'active';
};

/**
 * When to look again: at the start of the warning while active, then at every
 * whole second (so the countdown changes on the second, never twice in one).
 *
 * @param left - milliseconds left before the session ends
 * @param warnBefore - how long before the end the warning shows, in milliseconds
 *
 * @returns milliseconds until the next look
 */
export const nextCheckIn = (left: number, warnBefore: number) =>
	left > warnBefore ? left - warnBefore : left % 1000 || 1000;

/**
 * A countdown as minutes and seconds.
 *
 * @example
 * ```ts
 * formatCountdown(75); // '1:15'
 * formatCountdown(9); // '0:09'
 * ```
 *
 * @param seconds - the seconds left
 *
 * @returns m:ss
 */
export const formatCountdown = (seconds: number) => {
	const whole = Math.max(0, Math.ceil(seconds));

	return `${Math.trunc(whole / 60)}:${twoDigits(whole % 60)}`;
};
