import { onDemand, useOnDemandWindow } from '../../internal/on-demand.ts';

/**
 * The window of the settings: no page shows it when it opens, so its code and its
 * styles arrive when it is first opened, or ahead once the browser is idle.
 */
export const SETTINGS_WINDOW = onDemand(() => import('./SettingsWindow.tsx'));

/**
 * The window of a SettingsDialog, loaded on demand; closed, it keeps the category
 * it was left on.
 *
 * @param open - whether the dialog is open
 * @param onOpenChange - asks the app to close it
 *
 * @returns what the window loaded, or nothing while there is none to draw
 */
export const useSettingsWindow = (
	open: boolean,
	onOpenChange: (open: boolean) => void,
) => useOnDemandWindow(SETTINGS_WINDOW, open, onOpenChange);
