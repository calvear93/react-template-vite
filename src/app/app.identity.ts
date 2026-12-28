import { type IconName, type IconTileColor } from '#libs/ui-core';

/** What tells the application from the others at a glance. */
export interface AppIdentity {
	/** The area it belongs to, under its name. */
	area?: string;
	/** The color of the tile of its icon. */
	color?: IconTileColor;
	/** Its icon, on a tile; without it the app is drawn with `assets/logo.svg`. */
	icon?: IconName;
}

/**
 * The mark of the application, at the head of its menu and in «About». Its name is the
 * `APP_NAME` of its environment.
 *
 * @example
 * ```ts
 * export const identity: AppIdentity = { area: 'Operations', color: 'teal', icon: 'package' };
 * ```
 */
export const identity: AppIdentity = {};
