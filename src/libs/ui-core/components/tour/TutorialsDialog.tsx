import { type UiTexts } from '../../i18n/en.ts';
import { onDemand, useOnDemandWindow } from '../../internal/on-demand.ts';
import { type Tutorial } from './tour.model.ts';
import { type TourOptions } from './tour.start.ts';

/** The content of a `tutorials.json` (`tutorials.schema.json`). */
export interface TutorialsFile {
	/** In the order they are offered. */
	tutorials: readonly Tutorial[];
}

/**
 * The window of the tutorials: its code and its styles arrive when it is first
 * opened, or ahead once the browser is idle.
 */
export const TUTORIALS_WINDOW = onDemand(() => import('./TutorialsWindow.tsx'));

/**
 * The window where a person picks a tutorial of the app: what each one teaches, how
 * long it is and where they left it. A search finds them by their title or their
 * description. The one picked runs over the page (`startTour`),
 * and its end offers the next one not done yet. The progress is kept in the browser.
 *
 * The tutorials are data, in one JSON file (`tutorials.schema.json` says its shape);
 * their steps light the parts named with `data-tour`. Those with a `permission` show
 * only to whoever has it, as the `can` of PermissionProvider says; without a provider,
 * to nobody.
 *
 * @example
 * ```tsx
 * <TutorialsDialog
 *   current={() => pathname}
 *   go={navigate}
 *   load={async () => (await import('./tutorials.json')).default}
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 * />
 * ```
 *
 * @returns tutorials dialog
 */
export const TutorialsDialog = (props: TutorialsDialogProps) => {
	const loaded = useOnDemandWindow(
		TUTORIALS_WINDOW,
		props.open,
		props.onOpenChange,
	);

	return loaded ? <loaded.TutorialsWindow {...props} /> : null;
};

export interface TutorialsDialogProps extends Pick<
	TourOptions,
	'current' | 'go'
> {
	open: boolean;
	className?: string;
	labels?: Partial<UiTexts['tutorials']>;
	/** Where the browser keeps the progress: give each app of a site its own. */
	storageKey?: string;
	/** Replaces some of the texts of the card of each step. */
	tourLabels?: Partial<UiTexts['tour']>;
	/** Brings the tutorials, when the window opens. */
	load: () => Promise<TutorialsFile>;
	onOpenChange: (open: boolean) => void;
}
