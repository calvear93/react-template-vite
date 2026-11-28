import { useEffect, useState } from 'react';

/** How long a navigation runs unseen: one that ends sooner shows nothing. */
const DELAY = 150;

/**
 * Whether the bar of a navigation runs: not for its first moment, then until it
 * ends. How far it creeps is drawn by the stylesheet, so nothing renders while it
 * runs.
 *
 * @example
 * ```ts
 * const isRunning = useNavigationProgress(active);
 * ```
 *
 * @param active - whether a navigation is under way
 *
 * @returns whether the bar runs
 */
export const useNavigationProgress = (active: boolean) => {
	const [wasActive, setWasActive] = useState(active);
	const [isRunning, setIsRunning] = useState(false);

	// the navigation is over: the bar stops and completes
	if (active !== wasActive) {
		setWasActive(active);
		if (!active) setIsRunning(false);
	}

	useEffect(() => {
		if (!active) return;

		const start = setTimeout(() => setIsRunning(true), DELAY);

		return () => clearTimeout(start);
	}, [active]);

	return isRunning;
};
