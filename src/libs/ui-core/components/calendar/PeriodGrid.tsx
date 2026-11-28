import {
	type ComponentProps,
	type KeyboardEvent,
	useEffect,
	useId,
	useRef,
} from 'react';
import { cx } from '../../internal/cx.ts';
import { Button } from '../button/Button.tsx';
import { type PeriodCell } from './period.model.ts';
import styles from './Calendar.module.css';

/** As many cells as a row of the grid has. */
const COLUMNS = 3;

/** How far each key moves the focus, in cells; `page` is what PageUp and PageDown go by. */
const stepOf = (
	key: string,
	index: number,
	count: number,
	page: number,
	isShifted: boolean,
) => {
	const steps: Record<string, number> = {
		ArrowDown: COLUMNS,
		ArrowLeft: -1,
		ArrowRight: 1,
		ArrowUp: -COLUMNS,
		End: Math.min(COLUMNS - 1 - (index % COLUMNS), count - 1 - index),
		Home: -(index % COLUMNS),
		PageDown: isShifted ? page * 10 : page,
		PageUp: isShifted ? -page * 10 : -page,
	};

	return steps[key];
};

/**
 * The grid MonthCalendar and YearCalendar draw alike: the period shown between two
 * round arrows, said when it changes, and its cells in rows of three with one Tab
 * stop. The arrows move by one, ↑ ↓ by a row, Home and End to the ends of the row,
 * PageUp and PageDown by `page` (with Shift, ten times as far), Enter or Space pick.
 * Its parent holds the cell in focus and moves it (`onMove`), across pages too.
 *
 * @returns grid of periods
 */
export const PeriodGrid = ({
	cells,
	className,
	focused,
	focusOnMount = false,
	next,
	onMove,
	onPick,
	page,
	previous,
	title,
	...props
}: PeriodGridProps) => {
	const titleId = useId();
	const grid = useRef<HTMLDivElement>(null);
	const wantsFocus = useRef(focusOnMount);

	// the roving focus follows the cell in focus, when a key moved it
	useEffect(() => {
		if (!wantsFocus.current) return;

		wantsFocus.current = false;
		grid.current
			?.querySelector<HTMLElement>(`[data-value="${focused}"]`)
			?.focus();
	}, [focused]);

	const handleKeyDown = (
		event: KeyboardEvent<HTMLButtonElement>,
		index: number,
	) => {
		const step = stepOf(
			event.key,
			index,
			cells.length,
			page,
			event.shiftKey,
		);

		if (step === undefined) return;

		event.preventDefault();
		wantsFocus.current = true;
		onMove(step);
	};

	return (
		<div className={cx(styles.root, className)} {...props}>
			<div className={styles.navigation}>
				<Button
					disabled={previous.disabled}
					icon='chevron-left'
					iconOnly
					onClick={previous.onClick}
					size='sm'
					variant='outlined'
				>
					{previous.label}
				</Button>
				<span
					aria-live='polite'
					className={styles.periodTitle}
					id={titleId}
				>
					{title}
				</span>
				<Button
					disabled={next.disabled}
					icon='chevron-right'
					iconOnly
					onClick={next.onClick}
					size='sm'
					variant='outlined'
				>
					{next.label}
				</Button>
			</div>

			<div
				aria-labelledby={titleId}
				className={styles.grid}
				ref={grid}
				role='grid'
			>
				{Array.from(
					{ length: Math.ceil(cells.length / COLUMNS) },
					(_, row) => (
						<div
							className={styles.periodRow}
							key={cells[row * COLUMNS]?.value}
							role='row'
						>
							{cells
								.slice(row * COLUMNS, row * COLUMNS + COLUMNS)
								.map((cell, column) => (
									<span key={cell.value} role='gridcell'>
										<button
											aria-current={
												cell.isCurrent
													? 'date'
													: undefined
											}
											aria-label={
												cell.spoken === cell.label
													? undefined
													: cell.spoken
											}
											aria-pressed={cell.isPressed}
											className={cx(
												styles.day,
												styles.period,
											)}
											data-value={cell.value}
											disabled={cell.isDisabled}
											onClick={() => onPick(cell.value)}
											onKeyDown={(event) =>
												handleKeyDown(
													event,
													row * COLUMNS + column,
												)
											}
											tabIndex={
												cell.value === focused ? 0 : -1
											}
											type='button'
										>
											{cell.label}
										</button>
									</span>
								))}
						</div>
					),
				)}
			</div>
		</div>
	);
};

/** An arrow of the head of the grid. */
interface PeriodStep {
	disabled: boolean;
	label: string;
	onClick: () => void;
}

export interface PeriodGridProps extends Omit<
	ComponentProps<'div'>,
	'children' | 'title'
> {
	/** The value of the cell with the Tab stop. */
	focused: string;
	next: PeriodStep;
	/** As many cells as PageUp and PageDown move by. */
	page: number;
	previous: PeriodStep;
	/** The period shown, in words: its year, its decade. */
	title: string;
	/** The cells of the page shown, with their state. */
	cells: (PeriodCell & {
		isCurrent: boolean;
		isDisabled: boolean;
		isPressed: boolean;
	})[];
	/** Puts the focus on its cell when it appears (a grid that just opened). */
	focusOnMount?: boolean;
	/** Moves the cell in focus by a number of cells (negative: back). */
	onMove: (step: number) => void;
	onPick: (value: string) => void;
}
