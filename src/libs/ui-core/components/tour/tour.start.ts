import { getLocale } from '../../format/locale.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { textsOf } from '../../i18n/texts.ts';
import { onDemand, tellNotLoaded } from '../../internal/on-demand.ts';
import { type TourEngine, type TourEngineOptions } from './tour.store.ts';

/**
 * What draws and runs a tour: no page shows it when it opens, so its code and its
 * styles arrive with the first tour, or ahead once the browser is idle.
 */
export const TOUR = onDemand(() => import('./tour.part.ts'));

export interface TourOptions extends Omit<
	TourEngineOptions,
	'classes' | 'onClose'
> {
	/** Replaces some of the texts of its card. */
	labels?: Partial<UiTexts['tour']>;
}

/** A tour on screen. */
export interface OpenTour extends Pick<TourOptions, 'ending' | 'labels'> {
	/** One per tour: another one starts over. */
	id: number;
	engine: TourEngine;
}

const listeners = new Set<() => void>();
let current: OpenTour | null = null;
/** The last tour asked for: one asked for while it loads takes its place. */
let lastId = 0;

const emit = (next: OpenTour | null) => {
	current = next;

	for (const listener of listeners) listener();
};

/**
 * Leaves the tour on screen, or the one about to start, if there is one.
 *
 * @returns once it is out of the page
 */
export const stopTour = async () => {
	lastId += 1;
	await current?.engine.stop();
};

/**
 * Starts a guided tour over the page: one part lit at a time, named by its
 * `data-tour`, with a card that explains it or asks the person to use it.
 * Callable from any handler: the TourHost of UiProvider shows it. A tour already on
 * screen leaves first. The parts are looked for when their step comes, so a step
 * may be in another page (`route`) or in a dialog the step before opened.
 *
 * The kit knows no router: `current` says the address shown and `go` goes to
 * another, both as the routes of the steps are written.
 *
 * @example
 * ```tsx
 * void startTour({
 *   current: () => pathname,
 *   go: navigate,
 *   steps: [
 *     { target: 'filters', title: 'The filters', text: 'Type a **name**.', do: 'type' },
 *     { target: 'new-order', title: 'An order', text: 'Open it here.', do: 'click' },
 *   ],
 * });
 * ```
 *
 * @param options - the steps, and how the app says where it is and goes elsewhere
 *
 * @returns once it is on screen; one that could not be loaded is told to the person
 */
export const startTour = async ({ labels, ...options }: TourOptions) => {
	const isFree = stopTour();
	// taken before the wait: one asked for meanwhile, or a stop, is the last word
	const id = lastId;

	await isFree;

	try {
		const { openTour } = await TOUR.load();

		if (id !== lastId) return;

		const engine = openTour({
			...options,
			onClose: () => {
				if (current?.id === id) emit(null);
			},
		});

		emit({ id, ending: options.ending, engine, labels });
	} catch {
		tellNotLoaded(textsOf(getLocale()).onDemand);
	}
};

/** The store TourHost reads: the tour on screen, or none. */
export const tourStore = {
	getSnapshot: () => current,
	subscribe: (listener: () => void) => {
		listeners.add(listener);

		return () => {
			listeners.delete(listener);
		};
	},
};
