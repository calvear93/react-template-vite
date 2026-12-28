import { type ComponentProps } from 'react';
import { type IconName } from '../../icon/icon.registry.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import styles from './IconTile.module.css';

/** The colors of a tile: a white drawing reads on each. */
export const ICON_TILE_COLORS = [
	'blue',
	'purple',
	'pink',
	'red',
	'orange',
	'green',
	'teal',
	'graphite',
] as const;

export type IconTileColor = (typeof ICON_TILE_COLORS)[number];

/**
 * An icon in white on a tile of a color, as the one of an app; `soft`, the icon takes the
 * color and the tile hardly a tint of it: it tells the places of a menu apart at a glance. It is decoration, and its color says nothing by itself: the name
 * goes next to it. `blue` is the color of the app, whatever accent the person chose.
 *
 * @example
 * ```tsx
 * <IconTile color='orange' icon='document' />
 * <IconTile color='orange' icon='document' variant='soft' />
 * ```
 *
 * @returns icon tile
 */
export const IconTile = ({
	className,
	color = 'blue',
	icon,
	size = 'sm',
	variant = 'solid',
	...props
}: IconTileProps) => (
	<span
		aria-hidden='true'
		className={cx(styles.root, className)}
		data-color={color}
		data-size={size}
		data-variant={variant}
		{...props}
	>
		<Icon name={icon} size={size} />
	</span>
);

export interface IconTileProps extends Omit<
	ComponentProps<'span'>,
	'children' | 'color'
> {
	icon: IconName;
	color?: IconTileColor;
	/** `sm` (26 px, in a menu), `md` (36 px) or `lg` (52 px, over a title). */
	size?: 'lg' | 'md' | 'sm';
	/** `solid` (white on the color) or `soft` (the color on a tint of it: many together, as a menu). */
	variant?: 'soft' | 'solid';
}
