import { useEffect, useRef, useState } from 'react';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import {
	type DataTableDensity,
	type DataTableRowId,
	rangeBetween,
	readView,
	withSelection,
	writeView,
} from './data-table.model.ts';

const NONE: readonly never[] = [];

/**
 * The selection of a DataTable, by row id (its parent's to own, or its own): what
 * is selected, what the header checkbox says of the rows in the page, and the
 * handlers. `toggle` is the same function for the life of the table, so a row
 * that did not change is not drawn again when another is selected.
 *
 * @param options - the rows, how to identify them and the selection
 *
 * @returns the selection and its handlers
 */
export const useDataTableSelection = <Row>({
	getRowId,
	defaultSelected,
	isRowSelectable,
	onSelectedChange,
	rows,
	selected,
}: {
	getRowId: (row: Row) => DataTableRowId;
	defaultSelected: readonly DataTableRowId[] | undefined;
	rows: readonly Row[];
	selected: readonly DataTableRowId[] | undefined;
	isRowSelectable?: (row: Row) => boolean;
	onSelectedChange?: (selected: readonly DataTableRowId[]) => void;
}) => {
	const [ids, setIds] = useControllableState<readonly DataTableRowId[]>({
		defaultValue: defaultSelected ?? NONE,
		onChange: onSelectedChange,
		value: selected,
	});
	// the row pressed last: where a range with Shift starts
	const anchor = useRef<DataTableRowId>(undefined);
	const has = new Set(ids);
	const pageIds = (
		isRowSelectable ? rows.filter((row) => isRowSelectable(row)) : rows
	).map((row) => getRowId(row));
	const onPage = pageIds.filter((id) => has.has(id)).length;
	const latest = useRef({ ids, pageIds, setIds });

	// what the handlers read when they run: they are made once
	useEffect(() => {
		latest.current = { ids, pageIds, setIds };
	});

	const [toggle] = useState(
		() => (id: DataTableRowId, isSelected: boolean, isRange: boolean) => {
			const now = latest.current;
			const changing = isRange
				? rangeBetween(now.pageIds, anchor.current, id)
				: [id];

			anchor.current = id;
			now.setIds(withSelection(now.ids, changing, isSelected));
		},
	);

	return {
		/** How many rows are selected, in this page or not. */
		count: ids.length,
		has,
		ids,
		/** Every row of the page that may be selected is. */
		isAll: pageIds.length > 0 && onPage === pageIds.length,
		isSome: onPage > 0 && onPage < pageIds.length,
		toggle,
		clear: () => setIds([]),
		/** The head checkbox works: rows to select, and data that is not loading or failed. */
		canSelectPage: (status: string) =>
			pageIds.length > 0 && status === 'idle',
		/** Selects the rows of the page, or none of them; other pages keep theirs. */
		togglePage: (isSelected: boolean) =>
			setIds(withSelection(ids, pageIds, isSelected)),
	};
};

/**
 * How the person left a DataTable: the columns hidden and the density, each its
 * parent's to own or its own, and remembered under `storageKey` (read once, when
 * the table is mounted; a controlled value wins over what was kept).
 *
 * @param options - the hidden columns and the density, controlled or not
 *
 * @returns the view and its setters
 */
export const useDataTableView = ({
	defaultDensity,
	defaultHiddenColumns,
	density,
	hiddenColumns,
	onDensityChange,
	onHiddenColumnsChange,
	storageKey,
}: {
	defaultDensity: DataTableDensity | undefined;
	defaultHiddenColumns: readonly string[] | undefined;
	density: DataTableDensity | undefined;
	hiddenColumns: readonly string[] | undefined;
	storageKey: string | undefined;
	onDensityChange?: (density: DataTableDensity) => void;
	onHiddenColumnsChange?: (hidden: readonly string[]) => void;
}) => {
	const [stored] = useState(() => readView(storageKey));
	const [hidden, setHidden] = useControllableState<readonly string[]>({
		defaultValue: stored.hidden ?? defaultHiddenColumns ?? NONE,
		onChange: onHiddenColumnsChange,
		value: hiddenColumns,
	});
	const [shownDensity, setShownDensity] = useControllableState({
		defaultValue: stored.density ?? defaultDensity ?? 'comfortable',
		onChange: onDensityChange,
		value: density,
	});

	return {
		density: shownDensity,
		hidden,
		setDensity: (next: DataTableDensity) => {
			setShownDensity(next);
			writeView(storageKey, { density: next, hidden: [...hidden] });
		},
		setHidden: (next: readonly string[]) => {
			setHidden(next);
			writeView(storageKey, {
				density: shownDensity,
				hidden: [...next],
			});
		},
	};
};
