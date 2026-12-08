import { type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../../internal/cx.ts';
import styles from './Legend.module.css';

/** How many colours the chart palette has (`--ui-chart-1` … `--ui-chart-6`). */
export const CHART_PALETTE_SIZE = 6;

/**
 * The colour of the palette for a place: `--ui-chart-1` for the first, after the
 * sixth the first again.
 *
 * @param index - the place, from 0
 *
 * @returns a CSS colour that reads the token
 */
export const chartColor = (index: number) =>
	`var(--ui-chart-${(index % CHART_PALETTE_SIZE) + 1})`;

/**
 * What the colours of a chart, a calendar or a map mean: a swatch and its name,
 * with a figure after it when given. A list named by its `label`; the swatches
 * are drawn for the eye only (the name says it all). Without a `color` an item
 * takes the chart palette in its place (`--ui-chart-1` … `-6`), as a chart of the
 * kit does; any CSS colour is taken, a token preferably.
 *
 * @example
 * ```tsx
 * <Legend
 *   label='States of the agenda'
 *   items={[
 *     { label: 'Free', color: 'var(--ui-color-success-strong)' },
 *     { label: 'Busy', color: 'var(--ui-color-danger-line)', value: '12' },
 *   ]}
 * />
 * ```
 *
 * @returns legend
 */
export const Legend = ({
	className,
	items,
	label,
	orientation = 'horizontal',
	...props
}: LegendProps) => (
	<ul
		aria-label={label}
		className={cx(styles.root, className)}
		data-orientation={orientation}
		{...props}
	>
		{items.map((item, index) => (
			<li
				className={styles.item}
				data-shape={item.shape ?? 'square'}
				key={index}
				style={
					{
						'--ui-legend-color': item.color ?? chartColor(index),
					} as CSSProperties
				}
			>
				<span aria-hidden className={styles.swatch} />
				<span className={styles.label}>{item.label}</span>
				{item.value !== undefined && (
					<span className={styles.value}>{item.value}</span>
				)}
			</li>
		))}
	</ul>
);

/** One entry of a Legend. */
export interface LegendItem {
	/** What the colour means. */
	label: ReactNode;
	/** Any CSS colour, a token preferably; without it, the chart palette in its place. */
	color?: string;
	/** `square` (default) for an area or a bar, `line` for a line or a border. */
	shape?: 'line' | 'square';
	/** A figure after the name: a count, a total. */
	value?: ReactNode;
}

export interface LegendProps extends Omit<ComponentProps<'ul'>, 'children'> {
	items: readonly LegendItem[];
	/** Names the list for assistive technology. */
	label: string;
	/** A row that wraps (default) or a column. */
	orientation?: 'horizontal' | 'vertical';
}
