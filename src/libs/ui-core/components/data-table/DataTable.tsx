import {
	type ComponentProps,
	memo,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { Anchor } from '../../internal/anchor/Anchor.tsx';
import { counted } from '../../internal/counted.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { ScrollArea } from '../../internal/scroll-area/ScrollArea.tsx';
import { Alert } from '../alert/Alert.tsx';
import {
	type AsyncState,
	type AsyncStatus,
} from '../async-section/async-section.model.ts';
import { Button } from '../button/Button.tsx';
import { Checkbox } from '../checkbox/Checkbox.tsx';
import {
	ColumnFilter,
	type ColumnFilterProps,
} from '../column-filter/ColumnFilter.tsx';
import { Skeleton } from '../skeleton/Skeleton.tsx';
import { Spinner } from '../spinner/Spinner.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { useDataTableSelection, useDataTableView } from './data-table.hook.ts';
import {
	type DataTableDensity,
	type DataTableRowId,
	nodeText,
	visibleColumns,
} from './data-table.model.ts';
import { DataTableColumnMenu } from './DataTableColumnMenu.tsx';
import table from '../table/Table.module.css';
import styles from './DataTable.module.css';

const CONTROLS = 'a, button, input, select, textarea, label, summary';

/** The widths of the lines of the skeleton, in turn: a list, not a block. */
const LINE_WIDTHS = ['72%', '88%', '56%', '80%', '64%'];

type DataTableLabels = UiTexts['dataTable'];

/** The texts of a DataTable that can be given: those of the language, and the tooltip of a sortable header. */
export type DataTableTexts = DataTableLabels & {
	/** The tooltip of a sortable header. Default: `sortBy` and the title. */
	sort: (header: string) => string;
};

type Sorting<Row> = Pick<
	DataTableProps<Row>,
	'onSortChange' | 'sort' | 'sortHref'
> & { sortTitle: (header: string) => string };

/** The title of a column with its filter at its end (a ColumnFilter), when it has one. */
const Titled = <Row,>({
	children,
	column,
}: {
	children: ReactNode;
	column: DataTableColumn<Row>;
}) => {
	const { id, filter, header } = column;

	if (!filter) return children;

	const { label = typeof header === 'string' ? header : id, ...props } =
		filter;

	return (
		<span className={styles.titled}>
			{children}
			<ColumnFilter label={label} {...props} />
		</span>
	);
};

/** The title of a column that does not sort. */
const PlainHeader = <Row,>({ column }: { column: DataTableColumn<Row> }) => (
	<th
		className={cx(
			table.header,
			column.filter && styles.filterable,
			column.numeric && styles.numeric,
		)}
		scope='col'
	>
		<Titled column={column}>{column.header}</Titled>
	</th>
);

const SortHeader = <Row,>({
	column,
	onSortChange,
	sort,
	sortHref,
	sortTitle,
}: Sorting<Row> & { column: DataTableColumn<Row> }) => {
	const isActive = sort?.column === column.id;
	const title =
		typeof column.header === 'string'
			? sortTitle(column.header)
			: undefined;
	const content = (
		<>
			{column.header}
			<Icon name={isActive ? 'arrow-up' : 'sort'} size='xs' />
		</>
	);
	const sorter = sortHref ? (
		<Anchor
			className={styles.sort}
			href={sortHref(column.id)}
			title={title}
		>
			{content}
		</Anchor>
	) : (
		<button
			className={styles.sort}
			onClick={() => onSortChange?.(column.id)}
			title={title}
			type='button'
		>
			{content}
		</button>
	);
	let direction: 'ascending' | 'descending' | undefined;

	if (isActive)
		direction = sort.direction === 'desc' ? 'descending' : 'ascending';

	return (
		<th
			aria-sort={direction}
			className={cx(
				table.header,
				styles.sortable,
				column.filter && styles.filterable,
				column.numeric && styles.numeric,
			)}
			scope='col'
		>
			<Titled column={column}>{sorter}</Titled>
		</th>
	);
};

/** The checkbox of the head: every row of the page that may be selected, or none. */
const SelectAll = ({
	isAll,
	isDisabled,
	isSome,
	label,
	onToggle,
}: {
	isAll: boolean;
	isDisabled: boolean;
	isSome: boolean;
	label: string;
	onToggle: (isSelected: boolean) => void;
}) => (
	<th className={cx(table.header, styles.select, styles.all)} scope='col'>
		<Checkbox
			checked={isAll}
			className={styles.check}
			disabled={isDisabled}
			onChange={(event) => onToggle(event.target.checked)}
			ref={(node) => {
				// some of them: neither all nor none (a state HTML has no attribute for)
				if (node) node.indeterminate = isSome;
			}}
			size='sm'
		>
			<span className={styles.allText}>{label}</span>
		</Checkbox>
	</th>
);

/**
 * The head of the table: the checkbox of all its rows, the titles, those that sort
 * and their filters. In the card view it is the bar that selects, sorts and filters
 * the cards, introduced by what it does (`sortBy`, or `filterBy` when nothing sorts).
 */
const Head = <Row,>({
	columns,
	selectAll,
	sortTitle,
	texts,
	...sorting
}: Omit<Sorting<Row>, 'sortTitle'> & {
	columns: readonly DataTableColumn<Row>[];
	selectAll: ReactNode;
	/** The tooltip of a sortable header, when the one of the language is not it. */
	sortTitle: DataTableTexts['sort'] | undefined;
	texts: DataTableLabels;
}) => {
	let label: string | undefined;

	if (columns.some((column) => column.sortable)) label = texts.sortBy;
	else if (columns.some((column) => column.filter)) label = texts.filterBy;

	const title =
		sortTitle ??
		((header: string) => `${texts.sortBy} ${header.toLowerCase()}`);

	return (
		<thead
			className={cx(
				styles.head,
				Boolean(label || selectAll) && styles.sorts,
			)}
		>
			<tr data-label={label}>
				{selectAll}
				{columns.map((column) =>
					column.sortable ? (
						<SortHeader
							column={column}
							key={column.id}
							sortTitle={title}
							{...sorting}
						/>
					) : (
						<PlainHeader column={column} key={column.id} />
					),
				)}
			</tr>
		</thead>
	);
};

const BodyRow = <Row,>({
	rowId,
	attentionLabel,
	columns,
	getRowLabel,
	hidden,
	isSelectable,
	isSelected,
	needsWork,
	onRowOpen,
	onSelect,
	row,
	selectRowLabel,
}: {
	rowId: DataTableRowId;
	attentionLabel: string;
	columns: readonly DataTableColumn<Row>[];
	/** The ids of the hidden columns: the row leaves them out itself. */
	hidden: readonly string[];
	isSelectable: boolean;
	isSelected: boolean;
	needsWork: boolean;
	row: Row;
	selectRowLabel: DataTableLabels['selectRow'];
	/** Makes the row selectable: its checkbox, first. */
	onSelect?: (
		id: DataTableRowId,
		isSelected: boolean,
		isRange: boolean,
	) => void;
	getRowLabel?: (row: Row) => string;
	onRowOpen?: (row: Row) => void;
}) => {
	const shown = visibleColumns(columns, hidden);
	// the first column in sight that is not of actions opens the row, and names it
	const opener = shown.findIndex((column) => column.kind !== 'actions');
	const cells = shown.map((column) => column.cell(row));

	return (
		<tr
			className={cx(table.row, styles.row, onRowOpen && styles.opens)}
			data-attention={needsWork || undefined}
			data-row
			data-selected={isSelected || undefined}
		>
			{onSelect && (
				<td className={cx(table.cell, styles.cell, styles.select)}>
					<Checkbox
						checked={isSelected}
						className={styles.check}
						disabled={!isSelectable}
						onChange={(event) =>
							onSelect(
								rowId,
								event.target.checked,
								// the change of a checkbox is its click: Shift selects up to it
								(event.nativeEvent as MouseEvent).shiftKey,
							)
						}
						size='sm'
					>
						<VisuallyHidden>
							{selectRowLabel(
								getRowLabel?.(row) ?? nodeText(cells[opener]),
							)}
						</VisuallyHidden>
					</Checkbox>
				</td>
			)}
			{shown.map((column, index) => (
				<td
					className={cx(
						table.cell,
						styles.cell,
						column.numeric && styles.numeric,
					)}
					data-kind={column.kind}
					key={column.id}
				>
					<span aria-hidden className={styles.label}>
						{column.header}
					</span>
					<div className={styles.content}>
						{needsWork && index === opener && (
							<Icon
								className={styles.attention}
								label={attentionLabel}
								name='alert-triangle'
								size='xs'
							/>
						)}
						{onRowOpen && index === opener ? (
							<button
								className={styles.open}
								data-open
								onClick={() => onRowOpen(row)}
								type='button'
							>
								{cells[index]}
							</button>
						) : (
							cells[index]
						)}
					</div>
				</td>
			))}
		</tr>
	);
};

/** The rows of a first load: the shape of the table, read by nobody. */
const SkeletonRows = ({
	columns,
	count = 5,
	hasSelect,
}: {
	columns: readonly { id: string }[];
	count: number | undefined;
	hasSelect: boolean;
}) =>
	Array.from({ length: count }, (_, line) => (
		<tr
			aria-hidden
			className={cx(table.row, styles.row)}
			data-skeleton
			// the lines are only a shape: the index is their identity
			key={line}
		>
			{hasSelect && (
				<td className={cx(table.cell, styles.cell, styles.select)} />
			)}
			{columns.map((column, index) => (
				<td className={cx(table.cell, styles.cell)} key={column.id}>
					<Skeleton
						width={LINE_WIDTHS[(line + index) % LINE_WIDTHS.length]}
					/>
				</td>
			))}
		</tr>
	));

/**
 * A row of the table. Memoized by hand, the one exception to the React Compiler
 * doing it: it keeps a `.map` as a whole, not each of its elements, and a new
 * order, one row that changes or one that is selected would draw every row
 * again. It holds while `columns`, `onRowOpen` and `getRowLabel` are the same
 * ones between renders.
 */
const DataTableRow = memo(BodyRow) as typeof BodyRow;

/** The toolbar of the table: the actions of the page, and the column menu at its end. */
const Toolbar = ({
	children,
	menu,
}: {
	children: ReactNode;
	menu: ReactNode;
}) =>
	(children || menu) && (
		<div className={styles.toolbar}>
			{children}
			{menu}
		</div>
	);

/** What goes below the table. */
const Foot = ({ children }: { children: ReactNode }) =>
	children && <div className={styles.footer}>{children}</div>;

/** The bar of a selection: how many rows, the way out and the actions on them. */
const BulkBar = ({
	actions: getActions,
	clearLabel,
	count,
	onClear,
}: {
	clearLabel: string;
	/** How many rows are selected, in words; none: no bar. */
	count: string;
	/** Asked only while there is a selection. */
	actions: () => ReactNode;
	onClear: () => void;
}) => {
	if (!count) return null;

	const actions = getActions();

	return (
		<div className={styles.bulk}>
			<span className={styles.count}>{count}</span>
			<Button onClick={onClear} size='sm' variant='ghost'>
				{clearLabel}
			</Button>
			{actions && <div className={styles.actions}>{actions}</div>}
		</div>
	);
};

/** The error of a load, in the place of the rows: what happened and «Retry». */
const ErrorNotice = ({
	children,
	onRetry,
	retryLabel,
	title,
}: {
	children: ReactNode;
	onRetry: AsyncState['onRetry'];
	retryLabel: string;
	title: string;
}) => {
	const [isRetrying, setIsRetrying] = useState(false);

	const retry = async () => {
		setIsRetrying(true);

		try {
			await onRetry?.();
		} catch {
			// the error of a retry comes back through `status` and `error`: it is shown there
		} finally {
			setIsRetrying(false);
		}
	};

	return (
		<div className={styles.empty}>
			<Alert
				actions={
					onRetry && (
						<Button
							icon='refresh'
							loading={isRetrying}
							onClick={retry}
							size='sm'
							variant='outlined'
						>
							{retryLabel}
						</Button>
					)
				}
				// said when assistive technology is idle, not at once
				role='status'
				title={title}
				tone='danger'
			>
				{children}
			</Alert>
		</div>
	);
};

/** What a table shows for the state of its data and its rows. */
const phaseOf = ({
	hasEmpty,
	hasFilters,
	hasRows,
	status,
}: {
	hasEmpty: boolean;
	hasFilters: boolean;
	hasRows: boolean;
	status: DataTableStatus;
}) => {
	const isLoading = status === 'loading';
	const isEmpty = status === 'idle' && !hasRows && hasEmpty;

	return {
		/** `aria-busy` of the surface: there, or not at all. */
		busy: isLoading || undefined,
		// the empty state takes the place of the table, unless its filters must stay to be undone
		hasBody: !isEmpty || hasFilters,
		isEmpty,
		isError: status === 'error',
		/** No rows yet: rows of skeleton in their place. */
		isFirstLoad: isLoading && !hasRows,
		isLoading,
		/** Rows already there: they stay, out of reach. */
		isReloading: isLoading && hasRows,
	};
};

/**
 * The table itself in its scroll area: the head, the rows (or the skeleton of a
 * first load) and the veil of a reload.
 */
const TableArea = <Row,>({
	caption,
	density,
	head,
	isError,
	isFirstLoad,
	isReloading,
	loadingLabel,
	onRowOpen,
	rows,
	skeleton,
}: {
	caption: string;
	density: DataTableDensity;
	head: ReactNode;
	/** The rows are not shown: the error takes their place, under the head. */
	isError: boolean;
	isFirstLoad: boolean;
	isReloading: boolean;
	loadingLabel: string;
	onRowOpen: ((row: Row) => void) | undefined;
	rows: ReactNode;
	skeleton: ReactNode;
}) => {
	const body = useRef<HTMLTableSectionElement>(null);

	// a click anywhere on a row opens it, like its button; a control inside does its own thing
	useEffect(() => {
		const node = body.current;

		if (!node || !onRowOpen) return;

		const handleClick = (event: MouseEvent) => {
			const target = event.target as Element;
			const row = target.closest<HTMLElement>('tr[data-row]');

			if (!row || target.closest(CONTROLS)) return;

			row.querySelector<HTMLElement>('[data-open]')?.click();
		};

		node.addEventListener('click', handleClick);

		return () => node.removeEventListener('click', handleClick);
	}, [onRowOpen]);

	return (
		<div className={styles.body}>
			<ScrollArea
				aria-label={caption}
				className={cx(table.root, table[density], styles.scroller)}
			>
				<table className={table.table}>
					<caption>
						<VisuallyHidden>{caption}</VisuallyHidden>
					</caption>
					{head}
					<tbody inert={isReloading || undefined} ref={body}>
						{isFirstLoad && skeleton}
						{!isError && rows}
					</tbody>
				</table>
			</ScrollArea>

			{isReloading && (
				<div aria-hidden className={styles.veil}>
					<Spinner label={loadingLabel} size='md' variant='drops' />
				</div>
			)}
		</div>
	);
};

/** What the data of a table is doing: nothing, unless its page says so. */
const statusOf = (status: DataTableStatus = 'idle') => status;

/** Whether a table has a status of its own: one that loads, fails or selects. A plain one has none. */
const saysItsState = (
	status: DataTableStatus | undefined,
	selectable: boolean,
) => status !== undefined || selectable;

/**
 * A list of items: one surface with an optional toolbar, the table and its foot
 * (usually a Pager). Sortable headers say the order the data came in (only the
 * active column carries `aria-sort`); below 640px of its own width each row
 * becomes a card with its labels, so the table never scrolls the page sideways,
 * and its head becomes the bar that selects, sorts and filters the cards.
 *
 * With `onRowOpen` the row opens its item: the first column becomes its button
 * (keep that cell plain text), and a click anywhere on the row does the same.
 * `isRowAttention` marks a row that needs work: a tint, an icon and its words.
 *
 * Filters go in their own Card above it (a FilterBar); the `toolbar` is for
 * actions on the rows. A column may also take a filter by its title, as a
 * spreadsheet has it (`filter`: a ColumnFilter); the head stays mounted while
 * the rows reload, and above the empty state when a filter leaves none.
 *
 * `status` says what its data is doing. `loading` with no rows yet draws rows of
 * skeleton in its shape; with rows, they stay in place out of reach (`inert`)
 * under a veil, the head still in use. `error` shows the error under the head,
 * with «Retry» when there is `onRetry`. Both are announced politely.
 *
 * `selectable` gives each row a checkbox (named by `getRowLabel`, else by its
 * first cell) and the head one for the page; Shift selects a range. While rows
 * are selected a bar says how many and holds `bulkActions`. The selection is of
 * ids: it survives another order, and a row that leaves `rows` (another page, a
 * filter) stays selected until it is cleared or `selected` says otherwise.
 *
 * `columnMenu` adds «Columns» to the toolbar: the columns to show and the
 * density; `storageKey` remembers both.
 *
 * @example
 * ```tsx
 * <DataTable
 *   caption='Leaves to review'
 *   rows={leaves}
 *   getRowId={(leave) => leave.id}
 *   columns={[
 *     { id: 'folio', header: 'Folio', cell: (leave) => leave.folio, sortable: true },
 *     { id: 'worker', header: 'Worker', cell: (leave) => leave.worker },
 *     { id: 'state', header: 'Status', kind: 'state', cell: (leave) => <Badge>…</Badge> },
 *   ]}
 *   status={status} error={message} onRetry={reload}
 *   selectable
 *   bulkActions={(selected) => <Button size='sm' onClick={() => approve(selected)}>Approve</Button>}
 *   columnMenu storageKey='leaves.view'
 *   sort={sort} onSortChange={toggleSort}
 *   onRowOpen={(leave) => navigate(`/leaves/${leave.id}`)}
 *   footer={<Pager … />}
 *   empty={<EmptyState title='No leaves to review' />}
 * />
 * ```
 *
 * @returns data table
 */
export const DataTable = <Row,>({
	getRowId,
	bulkActions,
	caption,
	className,
	columnMenu = false,
	columns,
	defaultDensity,
	defaultHiddenColumns,
	defaultSelected,
	density,
	embedded = false,
	empty,
	error,
	footer,
	getRowLabel,
	hiddenColumns,
	isRowAttention,
	isRowSelectable,
	labels,
	onDensityChange,
	onHiddenColumnsChange,
	onRetry,
	onRowOpen,
	onSelectedChange,
	onSortChange,
	rows,
	selectable = false,
	selected,
	skeletonRows,
	sort,
	sortHref,
	status: givenStatus,
	storageKey,
	toolbar,
	...props
}: DataTableProps<Row>) => {
	const status = statusOf(givenStatus);
	const { locale } = useLocale();
	const texts = { ...useTexts().dataTable, ...defined(labels) };
	const view = useDataTableView({
		defaultDensity,
		defaultHiddenColumns,
		density,
		hiddenColumns,
		onDensityChange,
		onHiddenColumnsChange,
		storageKey,
	});
	const selection = useDataTableSelection({
		getRowId,
		defaultSelected,
		isRowSelectable,
		onSelectedChange,
		rows,
		selected,
	});
	const shown = visibleColumns(columns, view.hidden);
	const hasFilters = shown.some((column) => column.filter);
	const phase = phaseOf({
		hasEmpty: Boolean(empty),
		hasFilters,
		hasRows: rows.length > 0,
		status,
	});
	// how many rows are selected, in words: the bar shows it and the status says it
	const selectedText =
		selectable && selection.count > 0
			? counted(texts.selected, selection.count, locale)
			: '';

	return (
		<div
			aria-busy={phase.busy}
			className={cx(styles.root, embedded && styles.embedded, className)}
			data-density={view.density}
			data-status={status}
			{...props}
		>
			<Toolbar
				menu={
					columnMenu && (
						<DataTableColumnMenu
							columns={columns}
							density={view.density}
							hidden={view.hidden}
							labels={texts}
							onDensityChange={view.setDensity}
							onHiddenChange={view.setHidden}
						/>
					)
				}
			>
				{toolbar}
			</Toolbar>

			<BulkBar
				actions={() =>
					bulkActions?.(
						rows.filter((row) => selection.has.has(getRowId(row))),
						selection.ids,
					)
				}
				clearLabel={texts.clearSelection}
				count={selectedText}
				onClear={selection.clear}
			/>

			{/* there from the start for a table that loads or selects (a live region must exist
			    before its text changes); a plain table has none, so its page keeps one status */}
			{saysItsState(givenStatus, selectable) && (
				<VisuallyHidden role='status'>
					{phase.isLoading ? texts.loading : selectedText}
				</VisuallyHidden>
			)}

			{phase.hasBody && (
				<TableArea
					caption={caption}
					density={view.density}
					head={
						<Head
							columns={shown}
							onSortChange={onSortChange}
							selectAll={
								selectable && (
									<SelectAll
										isAll={selection.isAll}
										isDisabled={
											!selection.canSelectPage(status)
										}
										isSome={selection.isSome}
										label={texts.selectAll}
										onToggle={selection.togglePage}
									/>
								)
							}
							sort={sort}
							sortHref={sortHref}
							sortTitle={labels?.sort}
							texts={texts}
						/>
					}
					isError={phase.isError}
					isFirstLoad={phase.isFirstLoad}
					isReloading={phase.isReloading}
					loadingLabel={texts.loading}
					onRowOpen={onRowOpen}
					rows={rows.map((row) => {
						const id = getRowId(row);

						return (
							<DataTableRow
								attentionLabel={texts.attention}
								columns={columns}
								getRowLabel={getRowLabel}
								hidden={view.hidden}
								isSelectable={isRowSelectable?.(row) ?? true}
								isSelected={selectable && selection.has.has(id)}
								key={id}
								needsWork={isRowAttention?.(row) ?? false}
								onRowOpen={onRowOpen}
								onSelect={
									selectable ? selection.toggle : undefined
								}
								row={row}
								rowId={id}
								selectRowLabel={texts.selectRow}
							/>
						);
					})}
					skeleton={
						<SkeletonRows
							columns={shown}
							count={skeletonRows}
							hasSelect={selectable}
						/>
					}
				/>
			)}

			{phase.isError && (
				<ErrorNotice
					onRetry={onRetry}
					retryLabel={texts.retry}
					title={texts.error}
				>
					{error}
				</ErrorNotice>
			)}

			{phase.isEmpty && <div className={styles.empty}>{empty}</div>}

			<Foot>{footer}</Foot>
		</div>
	);
};

/** What the data of a DataTable is doing: nothing, loading, or it failed. */
export type DataTableStatus =
	Extract<AsyncStatus, 'error' | 'loading'> | 'idle';

export interface DataTableColumn<Row> {
	/** Identifies the column, and what it sorts by. */
	id: string;
	/** The title of the column: also the label of its cells in the card view. */
	header: ReactNode;
	/**
	 * A filter by the title, as a spreadsheet has it (ColumnFilter): the values to choose and
	 * where the choice goes. Filtering the rows stays the parent's.
	 */
	filter?: DataTableColumnFilter;
	/** `false`: the column menu cannot hide it. */
	hideable?: boolean;
	/** `state`: a badge that may wrap; `actions`: row buttons, without a label in the card view. */
	kind?: 'actions' | 'state';
	/** Figures and dates: tabular numbers, no wrap, aligned to the end. */
	numeric?: boolean;
	/** The header sorts by this column. */
	sortable?: boolean;
	/** The content of the cell of a row. */
	cell: (row: Row) => ReactNode;
}

/** The filter of a column: named by its title when that is a text, else by `label`. */
export interface DataTableColumnFilter extends Pick<
	ColumnFilterProps,
	'align' | 'labels' | 'onValueChange' | 'options' | 'value'
> {
	label?: string;
}

/** The order the rows came in. */
export interface DataTableSort {
	column: string;
	direction: 'asc' | 'desc';
}

export interface DataTableProps<Row> extends Omit<
	ComponentProps<'div'>,
	'children'
> {
	/** A stable key for each row: also what a selection holds. */
	getRowId: (row: Row) => DataTableRowId;
	/** Names the table for assistive technology. */
	caption: string;
	columns: readonly DataTableColumn<Row>[];
	rows: readonly Row[];
	/** Adds «Columns» to the toolbar: the columns to show and the density. */
	columnMenu?: boolean;
	/** The density it starts with, uncontrolled. Default: `comfortable`. */
	defaultDensity?: DataTableDensity;
	/** The ids of the columns hidden at first, uncontrolled. */
	defaultHiddenColumns?: readonly string[];
	/** The ids of the rows selected at first, uncontrolled. */
	defaultSelected?: readonly DataTableRowId[];
	/** `compact`: tighter cells, for a list of many columns. Makes it controlled. */
	density?: DataTableDensity;
	/** No surface of its own: inside a Card, a tab or a Drawer. */
	embedded?: boolean;
	/**
	 * Shown instead of the table when there are no rows and nothing is loading or failed: why,
	 * and what to do. With column filters the head stays above it, so a filter that left no row
	 * can be undone.
	 */
	empty?: ReactNode;
	/** What went wrong, under the title of the error (`status='error'`). */
	error?: ReactNode;
	/** Below the table: usually a Pager. */
	footer?: ReactNode;
	/** The ids of the hidden columns. Makes them controlled. */
	hiddenColumns?: readonly string[];
	/** The texts it shows by itself. */
	labels?: Partial<DataTableTexts>;
	/** Loads the data again: «Retry» in the error, busy until its promise settles. */
	onRetry?: AsyncState['onRetry'];
	/** Each row gets a checkbox, and the head one for the rows of the page. */
	selectable?: boolean;
	/**
	 * The ids of the selected rows. Makes the selection controlled. An id whose row is not in
	 * `rows` stays selected: take it out to drop it with its page.
	 */
	selected?: readonly DataTableRowId[];
	/** How many rows of skeleton a first load draws. Default: 5. */
	skeletonRows?: number;
	/** The order the rows came in: the active column and its direction. */
	sort?: DataTableSort;
	/** What its data is doing: `loading` (a first load, or a reload over its rows) or `error`. */
	status?: DataTableStatus;
	/** Remembers the hidden columns and the density in `localStorage` under this key. */
	storageKey?: string;
	/** Above the table, inside the surface: actions on the rows. */
	toolbar?: ReactNode;
	/**
	 * The actions on the selected rows, in the bar shown while there are any: the selected rows
	 * that are in `rows`, and every selected id (those of other pages too).
	 */
	bulkActions?: (
		selected: readonly Row[],
		ids: readonly DataTableRowId[],
	) => ReactNode;
	/** What a row is, for the name of its checkbox («Select …»). Default: its first cell. */
	getRowLabel?: (row: Row) => string;
	/** A row that needs work: marked, and said in words. */
	isRowAttention?: (row: Row) => boolean;
	/** A row that cannot be selected: its checkbox disabled, left out of «Select all». */
	isRowSelectable?: (row: Row) => boolean;
	onDensityChange?: (density: DataTableDensity) => void;
	onHiddenColumnsChange?: (hidden: readonly string[]) => void;
	/** Makes each row open its item. */
	onRowOpen?: (row: Row) => void;
	onSelectedChange?: (selected: readonly DataTableRowId[]) => void;
	/** A sortable header was chosen: the parent decides the new order. */
	onSortChange?: (column: string) => void;
	/** Makes sortable headers links: the URL that sorts by a column. */
	sortHref?: (column: string) => string;
}

export {
	type DataTableDensity,
	type DataTableRowId,
} from './data-table.model.ts';
