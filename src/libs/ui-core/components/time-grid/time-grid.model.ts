import { timeParts, toTime } from '../../format/time.ts';

/** The minutes since midnight of a time; `24:00` is the end of the day. */
const minutesOf = (time: string) => {
	if (time === '24:00') return 1440;

	const parts = timeParts(time);

	return parts && parts.hours * 60 + parts.minutes;
};

/**
 * The times of an agenda: from `start`, every `interval` minutes, before `end`. The
 * end is left out: it is when the last slot is over (08:00 to 13:00 every 20 minutes
 * ends with 12:40).
 *
 * @example
 * ```ts
 * gridSlots('08:00', '09:00', 20); // ['08:00', '08:20', '08:40']
 * ```
 *
 * @param start - the first time, `HH:mm`
 * @param end - when the day of the agenda ends, `HH:mm` (`24:00` for midnight)
 * @param interval - minutes between one time and the next (at least 1)
 *
 * @returns the times, in order; none when the limits are not times or end before they start
 */
export const gridSlots = (start: string, end: string, interval: number) => {
	const first = minutesOf(start);
	const last = minutesOf(end);
	const step = Math.max(1, Math.trunc(interval));

	if (first === undefined || last === undefined || last <= first) return [];

	return Array.from(
		{ length: Math.ceil((last - first) / step) },
		(_, index) => {
			const minutes = first + index * step;

			return toTime(Math.trunc(minutes / 60), minutes % 60);
		},
	);
};
