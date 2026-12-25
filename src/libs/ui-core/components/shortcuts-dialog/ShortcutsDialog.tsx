import { type UiTexts } from '../../i18n/en.ts';
import { onDemand, useOnDemandWindow } from '../../internal/on-demand.ts';
import { isPageCovered } from '../../internal/page-covered.ts';
import { useHotkeys } from '../../internal/use-hotkeys.hook.ts';
import { type AppShellSection } from '../app-shell/AppShell.tsx';

/**
 * The window of the shortcuts: its code and its styles arrive when it is first
 * opened, or ahead once the browser is idle.
 */
export const SHORTCUTS_WINDOW = onDemand(() => import('./ShortcutsWindow.tsx'));

/**
 * The window that lists the shortcuts of an app: those of the menu of its AppShell
 * (`shortcuts`) and its own. The key «?» opens it from anywhere in the page, except
 * in a field or over a dialog.
 *
 * It only lists: what a shortcut does is of whoever listens to it (`useHotkeys`).
 *
 * @example
 * ```tsx
 * <ShortcutsDialog
 *   items={[{ keys: ['mod', 'K'], label: 'Search' }]}
 *   menu={MENU}
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 * />
 * ```
 *
 * @returns shortcuts dialog
 */
export const ShortcutsDialog = (props: ShortcutsDialogProps) => {
	const { onOpenChange, open } = props;
	const loaded = useOnDemandWindow(SHORTCUTS_WINDOW, open, onOpenChange);

	useHotkeys([
		{
			keys: 'shift+?',
			enabled: () => !isPageCovered(),
			onPress: () => onOpenChange(true),
		},
	]);

	return loaded ? <loaded.ShortcutsWindow {...props} /> : null;
};

/** A shortcut, as the window lists it. */
export interface Shortcut {
	/** The keys, in the order pressed (`['mod', 'K']`), as a Kbd takes them. */
	keys: readonly string[];
	/** What it does. */
	label: string;
}

export interface ShortcutsDialogProps {
	open: boolean;
	className?: string;
	/** The shortcuts of the app. */
	items?: readonly Shortcut[];
	labels?: Partial<UiTexts['shortcuts']>;
	/** The menu of an AppShell with `shortcuts`: its first nine links are listed. */
	menu?: readonly AppShellSection[];
	onOpenChange: (open: boolean) => void;
}
