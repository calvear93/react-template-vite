import {
	type ComponentProps,
	type CSSProperties,
	Fragment,
	type ReactNode,
	type RefObject,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useConfirm } from '../alert-dialog/dialogs.hook.ts';
import { Button } from '../button/Button.tsx';
import { InfoNote } from '../info-note/InfoNote.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import {
	attachGrid,
	type EditableGridController,
	useEditableGrid,
} from './editable-grid.hook.ts';
import {
	type EditableGridLabels,
	type EditableGridTexts,
	gridTexts,
} from './editable-grid.labels.ts';
import {
	type EditableGridColumn,
	type EditableGridInputRow,
	type EditableGridLookup,
	type GridColumn,
	toGridColumns,
} from './editable-grid.model.ts';
import { createGridStore, type GridStore } from './editable-grid.store.ts';
import { EditableGridHandle } from './EditableGridHandle.tsx';
import { EditableGridMenu } from './EditableGridMenu.tsx';
import { EditableGridRow } from './EditableGridRow.tsx';
import { EditableGridSuggestions } from './EditableGridSuggestions.tsx';
import { createCommands } from './grid-commands.ts';
import { type GridSegment } from './grid-window.model.ts';
import { useGridEvents } from './use-grid-events.hook.ts';
import { useGridMenu } from './use-grid-menu.hook.ts';
import { useGridSuggestions } from './use-grid-suggestions.hook.ts';
import { useGridWindow } from './use-grid-window.hook.ts';
import styles from './EditableGrid.module.css';

export type { EditableGridController } from './editable-grid.hook.ts';
export type {
	EditableGridColumn,
	EditableGridError,
	EditableGridErrorSource,
	EditableGridInputRow,
	EditableGridLookup,
	EditableGridRow,
	EditableGridSource,
	EditableGridSuggest,
	EditableGridSuggestion,
	EditableGridTag,
} from './editable-grid.model.ts';

/** The cell of a row and a column, if it is in the page. */
const cellAt = (
	body: HTMLElement | null,
	row: number,
	key: string | undefined,
) =>
	[
		...(body?.querySelectorAll<HTMLElement>(`[data-row="${row}"]`) ?? []),
	].find((control) => control.dataset.column === key);

interface HeadProps extends Omit<ComponentProps<'thead'>, 'children'> {
	after: string | undefined;
	columns: readonly GridColumn[];
	lookup: { title: string; width?: string } | undefined;
	store: GridStore;
	texts: EditableGridTexts;
}

/** The head: the title of a column selects it, the # every cell; a column selected whole is marked. */
const Head = ({
	after,
	columns,
	lookup,
	store,
	texts,
	...props
}: HeadProps) => {
	const mark = useSyncExternalStore(store.subscribe, store.headMark);
	const [left, right] = mark === '' ? [-1, -1] : mark.split(':').map(Number);

	return (
		<thead {...props}>
			<tr aria-rowindex={1}>
				<th className={styles.numberHead} data-number scope='col'>
					#
				</th>
				{columns.map((column, col) => (
					<Fragment key={column.key}>
						<th
							className={cx(
								styles.head,
								column.numeric && styles.numeric,
							)}
							data-column={column.key}
							data-selected={
								col >= left && col <= right ? true : undefined
							}
							scope='col'
							style={
								column.width
									? { width: column.width }
									: undefined
							}
						>
							{column.title}
						</th>
						{column.key === after && (
							<th
								scope='col'
								style={
									lookup?.width
										? { width: lookup.width }
										: undefined
								}
							>
								{lookup?.title}
							</th>
						)}
					</Fragment>
				))}
				<th className={styles.action} scope='col'>
					<VisuallyHidden>{texts.remove}</VisuallyHidden>
				</th>
			</tr>
		</thead>
	);
};

interface BodyProps extends Omit<ComponentProps<'tbody'>, 'children'> {
	gridId: string;
	after: string | undefined;
	columns: readonly GridColumn[];
	ref: RefObject<HTMLTableSectionElement | null>;
	rowHeight: number;
	segments: readonly GridSegment[];
	store: GridStore;
	texts: EditableGridTexts;
}

/** The rows in the page, and the room of the ones that are not. */
const Body = ({
	gridId,
	after,
	columns,
	rowHeight,
	segments,
	store,
	texts,
	...props
}: BodyProps) => {
	const isMulti = useSyncExternalStore(store.subscribe, store.isMulti);
	// the number, the columns, the lookup and the action
	const span = columns.length + (after === undefined ? 2 : 3);

	return (
		<tbody
			className={styles.body}
			data-multi={isMulti || undefined}
			{...props}
		>
			{/* one flat list: a row keeps its place in the page while the window moves around it */}
			{segments.flatMap((segment, order) =>
				segment.gap === undefined
					? Array.from(
							{ length: segment.end - segment.start },
							(_, offset) => (
								<EditableGridRow
									after={after}
									columns={columns}
									gridId={gridId}
									index={segment.start + offset}
									key={segment.start + offset}
									store={store}
									texts={texts}
								/>
							),
						)
					: [
							<tr aria-hidden key={`gap-${order}`}>
								<td
									className={styles.gap}
									colSpan={span}
									style={{ height: segment.gap * rowHeight }}
								/>
							</tr>,
						],
			)}
		</tbody>
	);
};

/** The foot: how many rows have data, how many are wrong, and what the list of a cell holds. */
const Foot = ({
	note,
	store,
	texts,
}: {
	note: string;
	store: GridStore;
	texts: EditableGridTexts;
}) => {
	const totals = useSyncExternalStore(store.subscribe, store.totals);

	return (
		<div className={styles.footer}>
			<span>{texts.count(totals.filled, totals.total)}</span>
			{totals.errors > 0 && (
				<span className={styles.errors}>
					{texts.errors(totals.errors)}
				</span>
			)}
			{/* says how many suggestions a cell has: its list is only seen */}
			<VisuallyHidden aria-live='polite'>{note}</VisuallyHidden>
		</div>
	);
};

/**
 * A grid of rows to type or paste, as a spreadsheet: for a screen that loads many
 * rows at once. Needs `UiProvider` (it asks to confirm and raises toasts).
 *
 * - Every cell is an input (a native select for a column with `options`). Enter and
 *   the arrows move as in a spreadsheet (Enter on the last row adds one), Tab goes to
 *   the next cell.
 * - Cells are selected with a drag, Shift and a click or an arrow, the number of a row,
 *   the title of a column, the # or Ctrl+A. Ctrl+C and Ctrl+X take the selection as a
 *   spreadsheet's cells, Supr empties it, Ctrl+D fills it down, Escape goes back to the
 *   active cell; the square at its corner dragged down or up repeats it, and a double
 *   click on it fills down.
 * - A block copied from a spreadsheet and pasted in a cell fills the grid from there,
 *   adding the rows it needs up to `maxRows`; a block as wide as the grid (a whole row
 *   copied) goes from the first column of that row instead. A single value pasted over
 *   several cells fills them all.
 * - Ctrl+Z and Ctrl+Y undo and redo its changes (100 steps); while a text is typed in
 *   a cell, they are the input's own.
 * - A right click (or the Menu key, Shift+F10) opens its menu on the selection.
 * - `inherit`: an empty cell of a row typed in the grid takes the value of the typed
 *   row above. `lookup`: a read-only column that says what the value of another one
 *   is. `suggest`: a column whose cells offer what its search finds while typed in.
 *
 * Its rows are its own: the page reads and loads them through the controller of
 * `useEditableGrid()`, given as `grid`. Over a hundred rows, only the ones in sight
 * are in the page. Keep `columns` the same array between renders.
 *
 * @example
 * ```tsx
 * const COLUMNS: EditableGridColumn<'code' | 'quantity' | 'place'>[] = [
 *   { key: 'code', title: 'Code', placeholder: '200326', width: '11rem' },
 *   { key: 'quantity', title: 'Quantity', numeric: true, width: '6rem' },
 *   { key: 'place', title: 'Store', options: ['NORTH', 'SOUTH'] },
 * ];
 *
 * const grid = useEditableGrid<'code' | 'quantity' | 'place'>();
 *
 * <EditableGrid
 *   grid={grid}
 *   label='Items of the order'
 *   columns={COLUMNS}
 *   help='Copy cells in a spreadsheet and paste them here (Ctrl+V).'
 *   onRowsChange={setCount}
 * />
 * ```
 *
 * @returns editable grid
 */
export const EditableGrid = <Key extends string = string>({
	grid,
	addCount = 10,
	className,
	columns,
	defaultRows,
	emptyRows = 15,
	help,
	label,
	labels,
	lookup,
	maxRows = 5000,
	onRowsChange,
	...props
}: EditableGridProps<Key>) => {
	const { locale } = useLocale();
	const texts = gridTexts(
		{ ...useTexts().editableGrid, ...defined(labels) },
		locale,
	);
	const id = useId();
	const listId = `${id}-suggestions`;
	const confirm = useConfirm();
	const own = useEditableGrid<Key>();
	const controller = grid ?? own;
	const config = {
		columns: columns as readonly EditableGridColumn[],
		emptyRows,
		lookup: lookup as EditableGridLookup | undefined,
		maxRows,
	};
	const [store] = useState(() =>
		createGridStore(
			config,
			defaultRows as readonly EditableGridInputRow[] | undefined,
		),
	);
	const frame = useRef<HTMLDivElement>(null);
	const body = useRef<HTMLTableSectionElement>(null);
	const cols = toGridColumns(config.columns);
	const after = lookup ? (lookup.after ?? lookup.column) : undefined;
	const focus = useSyncExternalStore(store.subscribe, store.focus);
	const revealed = useSyncExternalStore(store.subscribe, store.revealed);
	const view = useGridWindow(store, frame);
	const commands = createCommands({ confirm, store, texts });
	const menu = useGridMenu({ commands, store, texts });
	const suggestions = useGridSuggestions({ listId, store, texts });
	const events = useGridEvents({
		commands,
		frame,
		menu,
		store,
		suggestions,
	});
	useLayoutEffect(() => {
		store.configure({
			columns,
			emptyRows,
			lookup,
			maxRows,
			// the rows with data are already counted for the foot: telling them costs nothing
			onChange: onRowsChange
				? () => onRowsChange(store.totals().filled)
				: undefined,
		} as {
			columns: readonly EditableGridColumn[];
			emptyRows: number;
			lookup: EditableGridLookup | undefined;
			maxRows: number;
			onChange: (() => void) | undefined;
		});
	}, [columns, emptyRows, lookup, maxRows, onRowsChange, store]);

	useLayoutEffect(() => attachGrid(controller, store), [controller, store]);

	useEffect(() => {
		store.connect();

		return () => {
			store.disconnect();
		};
	}, [store]);

	// an action asked the focus back for the active cell: its row is in the page by now
	useLayoutEffect(() => {
		const anchor = store.selection()?.anchor;

		if (!focus || !anchor) return;

		const control = cellAt(
			body.current,
			anchor.row,
			store.keys()[anchor.col],
		);

		control?.focus({ preventScroll: true });

		// as a spreadsheet: only as far as it takes to see the cell, never to the middle
		if (!focus.preventScroll)
			control
				?.closest('td')
				?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
	}, [focus, store]);

	// Shift and an arrow took the selection to a cell out of sight
	useLayoutEffect(() => {
		const end = store.selection()?.focus;

		if (revealed === 0 || !end) return;

		cellAt(body.current, end.row, store.keys()[end.col])
			?.closest('td')
			?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
	}, [revealed, store]);

	return (
		<div className={cx(styles.root, className)} {...props}>
			<div className={styles.toolbar}>
				<Button
					icon='plus'
					onClick={() => {
						store.addRows(addCount);
					}}
					size='sm'
					variant='outlined'
				>
					{texts.add(addCount)}
				</Button>
				<Button
					className={styles.remove}
					icon='trash'
					onClick={() => {
						void commands.empty();
					}}
					size='sm'
					variant='ghost'
				>
					{texts.empty}
				</Button>
			</div>

			{help && <InfoNote tone='info'>{help}</InfoNote>}

			<div
				className={styles.frame}
				onScroll={view.handleScroll}
				ref={frame}
				style={
					{
						'--ui-grid-head': `${view.metrics.headHeight}px`,
					} as CSSProperties
				}
			>
				<table
					aria-label={label}
					aria-rowcount={view.count + 1}
					className={styles.table}
					role='grid'
				>
					<Head
						after={after}
						columns={cols}
						lookup={lookup}
						store={store}
						texts={texts}
						{...events.head}
					/>
					<Body
						after={after}
						columns={cols}
						gridId={id}
						ref={body}
						rowHeight={view.metrics.rowHeight}
						segments={view.segments}
						store={store}
						texts={texts}
						{...events.body}
					/>
				</table>

				<EditableGridHandle
					frame={frame}
					metrics={view.metrics}
					store={store}
					title={texts.fillHandle}
				/>
			</div>

			<Foot note={suggestions.note} store={store} texts={texts} />

			{suggestions.list && (
				<EditableGridSuggestions
					id={listId}
					key={`${suggestions.list.row}:${suggestions.list.column.key}`}
					label={texts.suggestionsList}
					list={suggestions.list}
					onPick={suggestions.handlePick}
					onPoint={suggestions.handlePoint}
				/>
			)}

			<EditableGridMenu menu={menu.menu} onClose={menu.close} />
		</div>
	);
};

export interface EditableGridProps<Key extends string = string> extends Omit<
	ComponentProps<'div'>,
	'children' | 'onChange'
> {
	/** The controller of `useEditableGrid()`: how the page reads and loads its rows. */
	grid?: EditableGridController<Key>;
	/** The columns, in their order. The same array between renders. */
	columns: readonly EditableGridColumn<Key>[];
	/** The name of the grid. */
	label: string;
	/** How many empty rows its button adds. Default 10. */
	addCount?: number;
	/** The rows at first (see `setRows` of the controller). */
	defaultRows?: readonly EditableGridInputRow<Key>[];
	/** How many rows it has at least, empty ones to type in. Default 15. */
	emptyRows?: number;
	/** The note above it: how it is used. */
	help?: ReactNode;
	labels?: Partial<EditableGridLabels>;
	/** A read-only column that says what the value of another one is. */
	lookup?: EditableGridLookup<Key>;
	/** How many rows it takes at most: a paste, an insert or a fill stop there. Default 5000. */
	maxRows?: number;
	/**
	 * Tells that the rows changed, after each edit: a cell confirmed, a paste, a fill, rows
	 * added or removed, an undo. It gets how many rows have data (`grid.count()`); the rows
	 * themselves are read when they are needed, with `grid.getRows()`.
	 */
	onRowsChange?: (count: number) => void;
}
