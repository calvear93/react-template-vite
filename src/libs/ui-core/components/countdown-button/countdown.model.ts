import { twoDigits } from '../../internal/two-digits.ts';

/**
 * A wait as a clock: minutes and seconds (`0:42`, `1:00`), with the hours before
 * them from one hour on (`1:05:00`). A wait under nothing is `0:00`.
 *
 * @example
 * ```ts
 * formatCountdown(42); // '0:42'
 * formatCountdown(3900); // '1:05:00'
 * ```
 *
 * @param seconds - the whole seconds left
 *
 * @returns the clock
 */
export const formatCountdown = (seconds: number) => {
	const total = Math.max(0, Math.ceil(seconds));
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	const rest = twoDigits(total % 60);

	return hours > 0
		? `${hours}:${twoDigits(minutes)}:${rest}`
		: `${minutes}:${rest}`;
};

/**
 * The whole seconds left until a moment: a part of a second counts as one, so the
 * clock reads `0:01` until the very end and never `0:00` while it waits.
 *
 * @param endsAt - when the wait ends, in ms since the epoch
 * @param now - the time now, in ms since the epoch
 *
 * @returns the seconds left, zero once it ended
 */
export const secondsLeft = (endsAt: number, now: number) =>
	Math.max(0, Math.ceil((endsAt - now) / 1000));
