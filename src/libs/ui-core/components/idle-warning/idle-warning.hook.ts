import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
	type IdlePhase,
	idlePhaseOf,
	nextCheckIn,
} from './idle-warning.model.ts';

/** The channel the tabs of an app tell each other of activity on. */
export const IDLE_CHANNEL = 'ui.idle';

/** What counts as the person being there. */
const ACTIVITY_EVENTS = [
	'keydown',
	'pointerdown',
	'pointermove',
	'touchstart',
	'wheel',
] as const;

/** At most one message to the other tabs in this time, however much the pointer moves. */
const TELL_EVERY = 5000;

/** What one tab tells the others: when there was activity. */
interface IdleMessage {
	at: number;
}

/**
 * Counts the inactivity of the person: after `timeout` milliseconds without a
 * key, a press, a pointer that moves or a wheel, the session is over and
 * `onTimeout` runs; `warnBefore` milliseconds earlier it is in its warning, with
 * the seconds `remaining`. While warned, activity does not end the warning (the
 * pointer moving to answer it would): `stay()` does.
 *
 * The tabs of the app count together, through a `BroadcastChannel` where there is
 * one: activity in any tab keeps them all, and a «Seguir conectado» in one ends the
 * warning in every one. A tab that comes back to sight looks at once (its timers
 * may have slept in the background). Nothing renders on activity: a timer looks at
 * the time left when the warning is due, then every second until it ends.
 *
 * @example
 * ```ts
 * const idle = useIdle({ timeout: 15 * 60_000, warnBefore: 60_000, onTimeout: signOut });
 * idle.isWarning; // show the countdown: idle.remaining seconds
 * ```
 *
 * @param options - the times, what to do at the end, and whether it counts
 *
 * @returns the phase, the seconds left in the warning, `stay()` and `end()`
 */
export const useIdle = ({
	channel = IDLE_CHANNEL,
	disabled = false,
	onTimeout,
	timeout,
	warnBefore = 60_000,
}: UseIdleOptions) => {
	const [state, setState] = useState<{ left: number; phase: IdlePhase }>({
		left: warnBefore,
		phase: 'active',
	});
	// what the listeners read without a render: the last activity, and the phase
	const last = useRef(0);
	const phase = useRef<IdlePhase>('active');
	const control = useRef<{ end: () => void; stay: () => void }>(undefined);
	const handleTimeout = useEffectEvent(() => onTimeout?.());

	useEffect(() => {
		if (disabled) return;

		let timer: ReturnType<typeof setTimeout> | undefined;
		let toldAt = 0;
		const bus =
			typeof BroadcastChannel === 'function'
				? new BroadcastChannel(channel)
				: undefined;

		const show = (next: IdlePhase, left: number) => {
			phase.current = next;
			setState((previous) =>
				previous.phase === next && previous.left === left
					? previous
					: { left, phase: next },
			);
		};

		const check = () => {
			clearTimeout(timer);

			const left = last.current + timeout - Date.now();
			const next = idlePhaseOf(left, warnBefore);

			if (next === 'expired') {
				show(next, 0);
				handleTimeout();

				return;
			}

			show(next, next === 'warning' ? left : warnBefore);
			timer = setTimeout(check, nextCheckIn(left, warnBefore));
		};

		const tell = (at: number) => {
			toldAt = at;
			bus?.postMessage({ at } satisfies IdleMessage);
		};

		const handleActivity = () => {
			// the warning waits for an answer
			if (phase.current !== 'active') return;

			const now = Date.now();

			last.current = now;

			if (now - toldAt >= TELL_EVERY) tell(now);
		};

		const handleMessage = (event: MessageEvent<IdleMessage>) => {
			if (phase.current === 'expired') return;

			last.current = Math.max(last.current, event.data.at);

			// another tab answered the warning: this one ends it too
			if (phase.current === 'warning') check();
		};

		const handleVisibility = () => {
			if (document.visibilityState !== 'visible') return;

			check();
			handleActivity();
		};

		control.current = {
			end: () => {
				clearTimeout(timer);
				show('expired', 0);
			},
			stay: () => {
				last.current = Date.now();
				tell(last.current);
				check();
			},
		};

		last.current = Date.now();
		phase.current = 'active';
		timer = setTimeout(check, Math.max(0, timeout - warnBefore));
		bus?.addEventListener('message', handleMessage);
		document.addEventListener('visibilitychange', handleVisibility);

		for (const type of ACTIVITY_EVENTS)
			document.addEventListener(type, handleActivity, {
				capture: true,
				passive: true,
			});

		return () => {
			clearTimeout(timer);
			control.current = undefined;
			bus?.close();
			document.removeEventListener('visibilitychange', handleVisibility);

			for (const type of ACTIVITY_EVENTS)
				document.removeEventListener(type, handleActivity, {
					capture: true,
				});
		};
	}, [channel, disabled, timeout, warnBefore]);

	const current = disabled ? 'active' : state.phase;

	return {
		/** Ended by inactivity. */
		isIdle: current === 'expired',
		/** In the warning before the end. */
		isWarning: current === 'warning',
		phase: current,
		/** The seconds left before the end, while warned. */
		remaining: Math.ceil(state.left / 1000),
		/** Ends the session now, without `onTimeout` (the person signed out). */
		end: () => control.current?.end(),
		/** The person is there: the count starts again, in every tab. */
		stay: () => control.current?.stay(),
	};
};

export interface UseIdleOptions {
	/** Milliseconds without activity after which the session ends. */
	timeout: number;
	/** The name of the channel the tabs share; one per app (default `ui.idle`). */
	channel?: string;
	/** Not counting (no one is signed in). */
	disabled?: boolean;
	/** How long before the end the warning starts, in milliseconds (default a minute). */
	warnBefore?: number;
	/** Runs once the time is over. */
	onTimeout?: () => void;
}
