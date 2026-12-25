import { cx } from '../../internal/cx.ts';
import { createTour, type TourEngineOptions } from './tour.store.ts';
import styles from './Tour.module.css';

export { TourCard } from './TourCard.tsx';

/**
 * Starts the engine of a tour with the looks of the kit.
 *
 * @param options - what the tour goes through
 *
 * @returns the tour
 */
export const openTour = (options: Omit<TourEngineOptions, 'classes'>) =>
	createTour({
		...options,
		classes: {
			card: cx(styles.root, styles.card),
			ring: styles.ring,
			veil: cx(styles.root, styles.veil),
		},
	});
