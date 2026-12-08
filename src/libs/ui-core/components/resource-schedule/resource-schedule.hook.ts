import { useEffect, useState } from 'react';

/** How often the «now» line moves. */
const EVERY_MINUTE = 60_000;

/**
 * The moment the «now» line of a ResourceSchedule shows: the one given, or the
 * clock, read again every minute.
 *
 * @param given - a fixed moment, in milliseconds (a test, a schedule of another day)
 *
 * @returns the moment, in milliseconds
 */
export const useScheduleNow = (given: number | undefined) => {
	const [clock, setClock] = useState(() => Date.now());

	useEffect(() => {
		if (given !== undefined) return;

		const timer = setInterval(() => setClock(Date.now()), EVERY_MINUTE);

		return () => clearInterval(timer);
	}, [given]);

	return given ?? clock;
};
