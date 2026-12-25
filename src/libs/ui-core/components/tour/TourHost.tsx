import { useEffect, useSyncExternalStore } from 'react';
import { useOnDemand } from '../../internal/on-demand.ts';
import { stopTour, TOUR, tourStore } from './tour.start.ts';

/**
 * Shows the tours started with `startTour`: `UiProvider` mounts it, once per app.
 *
 * @returns the card of the tour on screen, or nothing
 */
export const TourHost = () => {
	const loaded = useOnDemand(TOUR);
	const tour = useSyncExternalStore(
		tourStore.subscribe,
		tourStore.getSnapshot,
		() => null,
	);

	// the veil is outside of the page of the app: it never outlives it
	useEffect(() => () => void stopTour(), []);

	return tour && loaded ? (
		<loaded.TourCard
			ending={tour.ending}
			engine={tour.engine}
			key={tour.id}
			labels={tour.labels}
		/>
	) : null;
};
