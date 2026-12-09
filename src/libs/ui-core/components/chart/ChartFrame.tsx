import { type ComponentProps, type ReactNode, type RefObject } from 'react';
import { cx } from '../../internal/cx.ts';
import { Popup, type PopupAnchor } from '../../internal/popup/Popup.tsx';
import { Legend, type LegendItem } from '../legend/Legend.tsx';
import { type useChart } from './chart.hook.ts';
import hidden from '../visually-hidden/VisuallyHidden.module.css';
import styles from './Chart.module.css';

/** The data of a chart as a table: what assistive technology reads instead of the drawing. */
export interface ChartTable {
	headers: readonly string[];
	rows: readonly (readonly string[])[];
}

/**
 * What every chart of the kit shares around its drawing: the drawing itself, an
 * image named by its `label` that the keyboard reaches with one Tab; the tooltip
 * of the active mark, in the top layer; the data as a table only assistive
 * technology reads, and what the arrows move to said aloud; the legend below.
 *
 * @returns the frame of a chart
 */
export const ChartFrame = ({
	box,
	chart,
	children,
	className,
	footer,
	height,
	label,
	legend,
	legendLabel,
	overlay,
	side,
	table,
	tips,
	width,
	...props
}: ChartFrameProps) => {
	const tip = chart.active === undefined ? undefined : tips[chart.active];
	// the mark the tooltip hangs from, looked up when the popup is placed
	const anchor: RefObject<PopupAnchor> = {
		current: {
			getBoundingClientRect: () =>
				box.current
					?.querySelector(`[data-mark='${chart.active}']`)
					?.getBoundingClientRect() ?? new DOMRect(),
		},
	};

	return (
		<div className={cx(styles.root, className)} {...props}>
			<div className={styles.box} ref={box}>
				<svg
					aria-label={label}
					className={styles.drawing}
					data-active={chart.active === undefined ? undefined : ''}
					focusable='true'
					onBlur={chart.handleBlur}
					onFocus={chart.handleFocus}
					onKeyDown={chart.handleKeyDown}
					onPointerLeave={chart.leave}
					role='img'
					tabIndex={tips.length > 0 ? 0 : undefined}
					viewBox={`0 0 ${width} ${height}`}
				>
					{children}
				</svg>
				{overlay}
			</div>

			<Popup
				align='center'
				anchor={anchor}
				aria-hidden
				className={styles.tip}
				gap={6}
				key={chart.active}
				minHeight={0}
				open={tip !== undefined}
				side={side}
			>
				<span className={styles.bubble}>{tip}</span>
			</Popup>

			<span className={hidden.root} role='status'>
				{chart.isFocused ? tip : undefined}
			</span>

			<table className={hidden.root}>
				<caption>{label}</caption>
				<thead>
					<tr>
						{table.headers.map((header) => (
							<th key={header} scope='col'>
								{header}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{table.rows.map(([head, ...cells], index) => (
						<tr key={index}>
							<th scope='row'>{head}</th>
							{cells.map((cell, column) => (
								<td key={column}>{cell}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>

			{legend && legend.length > 0 && (
				<Legend
					className={styles.legend}
					items={legend}
					label={legendLabel}
				/>
			)}

			{footer}
		</div>
	);
};

export interface ChartFrameProps extends Omit<
	ComponentProps<'div'>,
	'children'
> {
	/** The box the chart measures (`useChart`). */
	box: RefObject<HTMLDivElement | null>;
	/** The state of the chart (`useChart`), its box apart. */
	chart: Omit<ReturnType<typeof useChart>, 'box'>;
	/** The marks and axes, inside the SVG. */
	children: ReactNode;
	/** The height of the drawing, in the units of its viewBox. */
	height: number;
	label: string;
	/** Names the legend. */
	legendLabel: string;
	/** The side of a mark its tooltip prefers. */
	side: 'right' | 'top';
	table: ChartTable;
	/** The text of each mark's tooltip, in the order of `data-mark`. */
	tips: readonly string[];
	/** The width of the drawing, in the units of its viewBox. */
	width: number;
	/** Under the drawing, after the legend: a key the chart draws itself. */
	footer?: ReactNode;
	legend?: readonly LegendItem[];
	/** Laid over the drawing, for the eye: the centre of a donut. */
	overlay?: ReactNode;
}
