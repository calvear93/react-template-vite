import { useEffect, useEffectEvent, useState } from 'react';
import { secondsLeft } from './countdown.model.ts';

/**
 * A wait of some seconds that can start again. The time left is read from the
 * clock at each tick, never counted down by hand: a tab in the background, whose
 * timers the browser slows, shows the right time when it comes back. Each tick is
 * planned for the next change of second, so the clock never skips one.
 *
 * @param options - how long the wait is, whether it starts at once, and what to do at its end
 *
 * @returns the seconds left, whether it waits, and how to start it again
 */
export const useCountdown = ({
	autoStart,
	onComplete,
	seconds,
}: {
	autoStart: boolean;
	seconds: number;
	onComplete?: () => void;
}) => {
	const [clock, setClock] = useState(() => {
		const now = Date.now();

		return { endsAt: autoStart ? now + seconds * 1000 : undefined, now };
	});
	const complete = useEffectEvent(() => onComplete?.());
	const { endsAt, now } = clock;

	useEffect(() => {
		if (endsAt === undefined) return;

		let timer: ReturnType<typeof setTimeout> | undefined;

		const plan = () => {
			// the next change of second, or a whole one when it falls on one
			timer = setTimeout(
				() => {
					const time = Date.now();

					if (time >= endsAt) {
						setClock({ endsAt: undefined, now: time });
						complete();

						return;
					}

					setClock({ endsAt, now: time });
					plan();
				},
				(endsAt - Date.now()) % 1000 || 1000,
			);
		};

		plan();

		return () => clearTimeout(timer);
	}, [endsAt]);

	const start = () => {
		const time = Date.now();

		setClock({ endsAt: time + seconds * 1000, now: time });
	};

	return {
		isWaiting: endsAt !== undefined,
		remaining: endsAt === undefined ? 0 : secondsLeft(endsAt, now),
		start,
	};
};
