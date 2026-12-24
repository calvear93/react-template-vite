import { Fragment, memo, useSyncExternalStore } from 'react';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { Button } from '../button/Button.tsx';
import { Tooltip } from '../tooltip/Tooltip.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { type EditableGridTexts } from './editable-grid.labels.ts';
import { type GridColumn } from './editable-grid.model.ts';
import { type GridRowView, type GridStore } from './editable-grid.store.ts';
import { EditableGridLookup } from './EditableGridLookup.tsx';
import { cellMark } from './grid-range.model.ts';
import picker from '../../internal/select-picker/select-picker.module.css';
import styles from './EditableGrid.module.css';

interface CellProps {
	col: number;
	column: GridColumn;
	/** The id of the message of the row, read with its first cell. */
	describedBy: string | undefined;
	store: GridStore;
	texts: EditableGridTexts;
	view: GridRowView;
}

/**
 * A cell of a column of options: a native select, its open list drawn by the kit
 * where the browser allows it; a value out of them is shown as it is, marked.
 */
const SelectCell = ({
	col,
	column,
	describedBy,
	store,
	texts,
	view,
}: CellProps) => {
	const value = view.row.cells[column.key] ?? '';
	const options = column.options ?? [];
	// pasted or loaded and not allowed: never an empty cell while it is still sent
	const isUnknown =
		value !== '' && !options.some((option) => option.value === value);

	return (
		<span className={styles.select}>
			<select
				aria-describedby={col === 0 ? describedBy : undefined}
				aria-invalid={isUnknown || undefined}
				aria-label={texts.cell(column.title, view.index + 1)}
				className={cx(
					styles.cell,
					picker.picker,
					isUnknown && styles.cellError,
				)}
				data-column={column.key}
				data-row={view.index}
				onChange={(event) => {
					store.choose(view.index, column.key, event.target.value);
				}}
				title={isUnknown ? texts.notAllowedTitle(value) : undefined}
				value={value}
			>
				<option value=''>{texts.emptyOption}</option>
				{isUnknown && (
					<option value={value}>{texts.notAllowed(value)}</option>
				)}
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
			<Icon className={styles.indicator} name='chevron-down' size='sm' />
		</span>
	);
};

/** A cell to type in; one of a column that suggests is the box of its list. */
const InputCell = ({
	col,
	column,
	describedBy,
	store,
	texts,
	view,
}: CellProps) => {
	const list =
		view.suggesting?.key === column.key ? view.suggesting : undefined;

	return (
		<input
			aria-activedescendant={list?.active}
			aria-autocomplete={column.suggest ? 'list' : undefined}
			aria-controls={list?.listId}
			aria-describedby={col === 0 ? describedBy : undefined}
			aria-expanded={column.suggest ? list !== undefined : undefined}
			aria-label={texts.cell(column.title, view.index + 1)}
			autoComplete='off'
			className={styles.cell}
			data-column={column.key}
			data-row={view.index}
			inputMode={column.numeric ? 'decimal' : undefined}
			onChange={(event) => {
				store.type(view.index, column.key, event.target.value);
			}}
			placeholder={view.hints[col]}
			role={column.suggest ? 'combobox' : undefined}
			spellCheck={false}
			type='text'
			value={view.row.cells[column.key] ?? ''}
		/>
	);
};

const Row = ({ gridId, after, columns, index, store, texts }: RowProps) => {
	const view = useSyncExternalStore(store.subscribe, () =>
		store.viewOf(index),
	);
	const mask = useSyncExternalStore(store.subscribe, () =>
		store.maskOf(index),
	);

	if (!view) return null;

	const errorId = view.error ? `${gridId}-error-${index}` : undefined;
	const number = texts.figure(index + 1);

	return (
		<tr
			aria-rowindex={index + 2}
			className={styles.row}
			data-empty={view.row.isEmpty || undefined}
			data-error={view.error ? true : undefined}
			data-index={index}
		>
			<th className={styles.number} data-number scope='row'>
				{/* a row that could not be taken: its mark, its message on hover and read with its cells */}
				{view.error && (
					<>
						<Tooltip content={view.error} side='right'>
							<button
								aria-label={texts.rowError}
								className={styles.mark}
								type='button'
							>
								<Icon name='alert-circle' size='sm' />
							</button>
						</Tooltip>
						<VisuallyHidden id={errorId}>
							{view.error}
						</VisuallyHidden>
					</>
				)}
				{number}
			</th>
			{columns.map((column, col) => {
				const mark = cellMark(mask, col);
				const between = cellMark(mask, col, true);
				const Cell = column.options ? SelectCell : InputCell;

				return (
					<Fragment key={column.key}>
						<td
							aria-selected={mark.isSelected || undefined}
							className={cx(column.numeric && styles.numeric)}
							data-preview={mark.isPreview || undefined}
							data-range={mark.range}
						>
							<Cell
								col={col}
								column={column}
								describedBy={errorId}
								store={store}
								texts={texts}
								view={view}
							/>
						</td>
						{column.key === after && view.lookup && (
							<td
								data-preview={between.isPreview || undefined}
								data-range={between.range}
							>
								<EditableGridLookup
									store={store}
									texts={texts}
									view={view.lookup}
								/>
							</td>
						)}
					</Fragment>
				);
			})}
			<td className={styles.action}>
				<Tooltip content={texts.removeRow(index + 1)} describes={false}>
					<Button
						className={styles.remove}
						data-remove
						icon='trash'
						iconOnly
						size='sm'
						// the Tooltip says it, not the browser
						title={undefined}
						variant='ghost'
					>
						{texts.removeRow(index + 1)}
					</Button>
				</Tooltip>
			</td>
		</tr>
	);
};

/**
 * A row of the grid. It reads what it draws from the store, so a key typed in it
 * draws this row alone, and a selection only the rows it reaches. Memoized by hand,
 * the one exception to the React Compiler doing it (it keeps a `.map` as a whole, not
 * each of its elements): a scroll that brings rows in draws only those. It holds
 * while `columns` and `texts` are the same ones between renders.
 */
export const EditableGridRow = memo(Row);

interface RowProps {
	/** The id of the grid: the ids of the messages of its rows start with it. */
	gridId: string;
	/** The key of the column the lookup cell follows, if there is a lookup. */
	after: string | undefined;
	columns: readonly GridColumn[];
	index: number;
	store: GridStore;
	texts: EditableGridTexts;
}
