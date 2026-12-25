import { type Shortcut } from '#libs/ui-core';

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
	/** «Start a tutorial»: brings the tutorials, a JSON file with the shape of `tutorials.schema.json`. */
	tutorials?: () => Promise<{ default: unknown }>;
}

/**
 * What the application offers to whoever needs help: tutorials over its own pages and
 * the list of its shortcuts. Both are off until declared; «About» is always the last
 * category of the settings. How to write a tutorial: `src/libs/ui-core/README.md`, Tutorials.
 *
 * @example
 * ```ts
 * export const help: AppHelp = {
 *   description: 'The purchase orders of your area.',
 *   shortcuts: { items: [{ keys: ['mod', 'K'], label: 'Search' }], menu: true },
 *   tutorials: () => import('./tutorials.json'),
 * };
 * ```
 */
export const help: AppHelp = {};
