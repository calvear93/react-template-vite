import { useState } from 'react';
import {
	type EditableGridError,
	type EditableGridInputRow,
	type EditableGridRow,
} from './editable-grid.model.ts';
import { type GridStore } from './editable-grid.store.ts';

/** What a page does with an EditableGrid from its handlers. */
export interface EditableGridController<Key extends string = string> {
	/** Takes every mark away. */
	clearErrors: () => void;
	/** How many rows have data. */
	count: () => number;
	/**
	 * A value in a column of every row with data; for a column that inherits, also
	 * the value the typed rows without one take.
	 */
	fill: (key: Key, value: string) => void;
	/** The rows with data: their cells trimmed, the inherited ones filled, each with its grid row. */
	getRows: () => EditableGridRow<Key>[];
	/** Marks the rows that are wrong, by grid row or by source; the other marks go. */
	markErrors: (errors: readonly EditableGridError[]) => void;
	/** The rows of the grid, from outside (a draft, a file): what could be undone is forgotten. */
	setRows: (rows: readonly EditableGridInputRow<Key>[]) => void;
}

/** The grid a controller drives, and what it was asked before there was one. */
interface Binding {
	queue: ((store: GridStore) => void)[];
	store?: GridStore;
}

const bindings = new WeakMap<object, Binding>();

const createController = <Key extends string>() => {
	const binding: Binding = { queue: [] };

	// what is asked before the grid is in the page waits for it
	const run = (action: (store: GridStore) => void) => {
		if (binding.store) action(binding.store);
		else binding.queue.push(action);
	};

	const controller: EditableGridController<Key> = {
		count: () => binding.store?.totals().filled ?? 0,
		clearErrors: () => {
			run((store) => {
				store.markErrors([]);
			});
		},
		fill: (key, value) => {
			run((store) => {
				store.fill(key, value);
			});
		},
		getRows: () =>
			(binding.store?.readRows() ?? []) as EditableGridRow<Key>[],
		markErrors: (errors) => {
			run((store) => {
				store.markErrors(errors);
			});
		},
		setRows: (rows) => {
			run((store) => {
				store.setRows(rows as readonly EditableGridInputRow[]);
			});
		},
	};

	bindings.set(controller, binding);

	return controller;
};

/**
 * Gives a controller its grid: what it was asked before runs now, in its order.
 *
 * @param controller - the controller of `useEditableGrid()`
 * @param store - the state of the grid that takes it
 *
 * @returns what takes the grid away again
 */
export const attachGrid = (controller: object, store: GridStore) => {
	const binding = bindings.get(controller);

	if (!binding) return;

	binding.store = store;

	for (const action of binding.queue.splice(0)) action(store);

	return () => {
		if (binding.store === store) binding.store = undefined;
	};
};

/**
 * The controller of an EditableGrid: what the page asks it from its handlers (read
 * its rows, load others, fill a column, mark the rows that are wrong). Give it to
 * the grid as `grid`. It is the same object at every render; what is asked before
 * the grid is in the page runs when it is, and reads give nothing until then.
 *
 * @example
 * ```tsx
 * const grid = useEditableGrid<'code' | 'quantity'>();
 *
 * const save = async () => {
 *   const rejected = await api.save(grid.getRows());
 *
 *   grid.markErrors(rejected.map(({ gridRow, reason }) => ({ row: gridRow, message: reason })));
 * };
 *
 * <EditableGrid grid={grid} label='Items' columns={COLUMNS} />
 * ```
 *
 * @returns the controller
 */
export const useEditableGrid = <Key extends string = string>() =>
	useState(createController<Key>)[0];
