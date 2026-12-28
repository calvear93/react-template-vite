import { type CommandAction, type Shortcut } from '#libs/ui-core';

/** The help of the application. What is not declared here is not shown. */
export interface AppHelp {
	/** «Keyboard shortcuts», in the help and with the key «?». */
	shortcuts?: {
		/** The shortcuts of the app, to list: whoever does something with them listens (`useHotkeys`). */
		items?: readonly Shortcut[];
		/** Alt + 1 to 9 follow the links of the menu. */
		menu?: boolean;
	};
	/** One line under the name of the application in «About». */
	description?: string;
	/**
	 * The search in the header (Ctrl + K, ⌘ K): the pages of the menu and, when given, other
	 * pages and actions of the app. `true` for the menu alone.
	 */
	search?: true | { actions: readonly CommandAction[] };
	/** «Start a tutorial»: brings the tutorials, a JSON file with the shape of `tutorials.schema.json`. */
	tutorials?: () => Promise<{ default: unknown }>;
}

/**
 * What the application offers to whoever needs help: tutorials over its own pages and
 * the list of its shortcuts, and a search over it. All are off until declared; «About» is always the last
 * category of the settings. How to write a tutorial: `src/libs/ui-core/README.md`, Tutorials.
 *
 * @example
 * ```ts
 * export const help: AppHelp = {
 *   description: 'The purchase orders of your area.',
 *   search: true,
 *   shortcuts: { items: [{ keys: ['F2'], label: 'Edit' }], menu: true },
 *   tutorials: () => import('./tutorials.json'),
 * };
 * ```
 */
export const help: AppHelp = {};
