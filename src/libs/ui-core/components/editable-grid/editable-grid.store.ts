import {
	blankCells,
	type EditableGridColumn,
	type EditableGridError,
	type EditableGridErrorSource,
	type EditableGridInputRow,
	type EditableGridLookup,
	type EditableGridSource,
	type EditableGridTag,
	type GridCells,
	type GridColumn,
	type GridRow,
	inheritedValues,
	placeRows,
	readRows,
	toGridColumns,
	toGridRow,
} from './editable-grid.model.ts';
import { createEdits } from './grid-edits.ts';
import { createHistory } from './grid-history.model.ts';
import { createLookups, LOOKUP_FAILED } from './grid-lookup.model.ts';
import {
	clampCell,
	type GridCell,
	type GridSelection,
	type GridSpan,
	isMultiRange,
	isSameCell,
	rangeOf,
	rowMask,
} from './grid-range.model.ts';

/** How many changes can be undone. */
const HISTORY_STEPS = 100;

const NO_ERRORS: ReadonlyMap<number, string> = new Map();

/** What the grid was given: its columns, its limits and what it tells. */
export interface GridConfig {
	columns: readonly EditableGridColumn[];
	emptyRows: number;
	maxRows: number;
	lookup?: EditableGridLookup;
	onChange?: () => void;
}

/** What the lookup cell of a row says: its state, its text and the value it is about. */
export interface GridLookupView {
	state: string;
	text: string;
	value: string;
	badge?: EditableGridTag;
}

/** The list of suggestions open on a cell, and the option the arrows are on. */
export interface GridSuggesting {
	listId: string;
	active: string;
	key: string;
	row: number;
}

/** What a row draws: the same object while nothing of it changes. */
export interface GridRowView {
	error: string | undefined;
	/** The hint of the cell of each column, in their order. */
	hints: readonly string[];
	index: number;
	lookup: GridLookupView | undefined;
	row: GridRow;
	suggesting: GridSuggesting | undefined;
}

export interface GridTotals {
	errors: number;
	filled: number;
	total: number;
}

/** Where the focus is asked to go: the active cell, once per `tick`. */
export interface GridFocus {
	preventScroll: boolean;
	tick: number;
}

/** What a step of the history keeps: the rows, the defaults and the selection. */
interface GridPhoto {
	defaults: Readonly<Record<string, string>>;
	rows: readonly GridRow[];
	selection: GridSelection | null;
}

interface GridState extends GridPhoto {
	errors: ReadonlyMap<number, string>;
	focus: GridFocus | null;
	preview: GridSpan | null;
	/** Counts the times the cell at the far end of the selection was asked into sight. */
	reveal: number;
	suggesting: GridSuggesting | null;
}

/** How a change of several rows ends. */
export interface GridChange {
	defaults?: Readonly<Record<string, string>>;
	errors?: ReadonlyMap<number, string>;
	/** Gives the focus back to the active cell. */
	refocus?: boolean;
	selection?: GridSelection | null;
	/** Tells the page (`onChange`). */
	tell?: boolean;
}

const NO_LOOKUP: GridLookupView = { state: 'none', text: '', value: '' };

const isSameList = (a: readonly string[], b: readonly string[]) =>
	a.length === b.length && a.every((item, index) => item === b[index]);

/** A value of a source as the index of rows keeps it: a key without one is empty. */
const sourceValue = (value: number | string | null | undefined) =>
	String(value ?? '');

/**
 * Finds the row an error names by where it came from, as `isSameSource` matches
 * them: the same text in every key the error gives, the first such row. The rows
 * are read once per set of keys (one, as a rule), not once per error.
 *
 * @param rows - the rows of the grid
 *
 * @returns what finds the row of a source, if any
 */
const sourceFinder = (rows: readonly GridRow[]) => {
	// by the keys the errors give: the first row of each of their values
	const indexes = new Map<string, Map<string, GridRow>>();

	return (wanted: EditableGridErrorSource) => {
		const keys = Object.keys(wanted);
		const shape = JSON.stringify(keys);
		let index = indexes.get(shape);

		if (!index) {
			index = new Map();
			indexes.set(shape, index);

			for (const row of rows) {
				const { source } = row;

				if (!source) continue;

				const values = JSON.stringify(
					keys.map((key) => sourceValue(source[key])),
				);

				if (!index.has(values)) index.set(values, row);
			}
		}

		return index.get(
			JSON.stringify(keys.map((key) => sourceValue(wanted[key]))),
		);
	};
};

const isSameLookup = (a: GridLookupView, b: GridLookupView) =>
	a.state === b.state &&
	a.text === b.text &&
	a.value === b.value &&
	a.badge?.text === b.badge?.text &&
	a.badge?.tone === b.badge?.tone;

/**
 * The state of an editable grid, out of React: its rows (never changed in place, so a
 * step of the history is a reference to them), the selection, the marks of its rows
 * and what was looked up. A component reads it with `useSyncExternalStore` through a
 * snapshot that stays the same object while what it draws does: `viewOf` for a row,
 * `maskOf` for its part of the selection, `totals` for the foot.
 *
 * @param given - the columns, the limits and what the grid tells
 * @param initial - the rows at first
 *
 * @returns the store
 */
export const createGridStore = (
	given: GridConfig,
	initial: readonly EditableGridInputRow[] = [],
) => {
	const listeners = new Set<() => void>();
	const history = createHistory<GridPhoto>(HISTORY_STEPS);
	let views = new WeakMap<GridRow, GridRowView>();
	let described = new WeakMap<
		GridRow,
		{ version: number; view: GridLookupView }
	>();
	let config = given;
	let columns = toGridColumns(given.columns);
	let keys = columns.map(({ key }) => key);
	let blank = blankCells(keys);
	let lastId = 0;
	let tick = 0;
	let bulk = 0;
	// typed in a cell and not told yet: the next confirmation tells it
	let isPending = false;
	// the row as it was before its lookup column was typed in: what its lookup cell still says
	let typed: GridRow | undefined;
	let derived:
		| {
				defaults: GridState['defaults'];
				errors: GridState['errors'];
				firstEmpty: number;
				rows: GridState['rows'];
				totals: GridTotals;
				inherited?: Map<string, string[]>;
		  }
		| undefined;
	let state: GridState = {
		defaults: {},
		errors: NO_ERRORS,
		focus: null,
		preview: null,
		reveal: 0,
		rows: [],
		selection: null,
		suggesting: null,
	};

	const emit = () => {
		for (const listener of listeners) listener();
	};

	const lookups = createLookups(emit);

	const blankRow = (): GridRow => ({
		id: ++lastId,
		cells: blank,
		isEmpty: true,
	});

	const makeRow = (cells?: GridCells, source?: EditableGridSource) =>
		cells ? toGridRow(++lastId, cells, source) : blankRow();

	const photo = (): GridPhoto => ({
		defaults: state.defaults,
		rows: state.rows,
		selection: state.selection,
	});

	const clampSelection = (
		{ anchor, focus }: GridSelection,
		count: number,
	): GridSelection => {
		const next = {
			anchor: clampCell(anchor, count, keys.length),
			focus: clampCell(focus, count, keys.length),
		};
		const current = state.selection;

		return isSameCell(current?.anchor, next.anchor) &&
			isSameCell(current?.focus, next.focus) &&
			current
			? current
			: next;
	};

	const withoutErrors = (ids: readonly number[]) => {
		if (!ids.some((id) => state.errors.has(id))) return state.errors;

		const errors = new Map(state.errors);

		for (const id of ids) errors.delete(id);

		return errors;
	};

	/** Keeps the grid as it is now, before a change: the change can be undone. */
	const remember = () => {
		history.remember(photo());
		isPending = false;
		typed = undefined;
	};

	/**
	 * Ends a change of several rows: the selection kept inside the grid, the list of
	 * suggestions and the preview of a fill gone, everyone told once.
	 *
	 * @param rows - the rows now
	 * @param change - what else changed, and whether the focus and the page are told
	 */
	const apply = (
		rows: readonly GridRow[],
		{ defaults, errors, refocus, selection, tell }: GridChange = {},
	) => {
		const selected = selection === undefined ? state.selection : selection;

		bulk++;
		state = {
			...state,
			defaults: defaults ?? state.defaults,
			errors: errors ?? state.errors,
			preview: null,
			rows,
			selection: selected && clampSelection(selected, rows.length),
			suggesting: null,
			focus: refocus
				? { preventScroll: false, tick: ++tick }
				: state.focus,
		};
		emit();

		if (tell) config.onChange?.();
	};

	/** What is read of all the rows at once, worked out once per change of them. */
	const derive = () => {
		const { defaults, errors, rows } = state;

		if (
			derived?.rows === rows &&
			derived.defaults === defaults &&
			derived.errors === errors
		)
			return derived;

		let filled = 0;
		let firstEmpty = -1;

		for (const [index, row] of rows.entries()) {
			if (!row.isEmpty) filled++;
			else if (firstEmpty < 0) firstEmpty = index;
		}

		const before = derived?.totals;
		const isSameTotals =
			before?.filled === filled &&
			before.total === rows.length &&
			before.errors === errors.size;

		derived = {
			defaults,
			errors,
			firstEmpty,
			rows,
			totals:
				before && isSameTotals
					? before
					: { errors: errors.size, filled, total: rows.length },
		};

		return derived;
	};

	/** The hint of an empty cell: what it inherits, or the example in the first empty row. */
	const hintOf = (row: GridRow, index: number, column: GridColumn) => {
		const data = derive();

		// the value it inherits only on a row with other data: an empty row shows nothing
		if (column.inherit && !row.cells[column.key] && !row.isEmpty) {
			data.inherited ??= inheritedValues(
				state.rows,
				columns,
				state.defaults,
			);

			const inherited = data.inherited.get(column.key)?.[index];

			if (inherited) return inherited;
		}

		return index === data.firstEmpty ? (column.placeholder ?? '') : '';
	};

	const lookupOf = (row: GridRow): GridLookupView => {
		const lookup = config.lookup;
		const value = lookup ? (row.cells[lookup.column] ?? '').trim() : '';

		if (!lookup || !value) return NO_LOOKUP;

		const own = lookup.describe?.(row.cells);

		if (own)
			return {
				badge: own.badge,
				state: own.state ?? 'custom',
				text: own.text ?? '',
				value,
			};

		if (lookup.accepts && !lookup.accepts(value))
			return { state: 'none', text: '', value };

		const answer = lookups.read(value);

		if (answer === LOOKUP_FAILED)
			return { state: 'failed', text: '', value };
		if (answer === undefined)
			return { state: 'searching', text: '', value };
		if (answer === null) return { state: 'missing', text: '', value };

		return { state: 'found', text: answer, value };
	};

	/** What the lookup cell of a row says, the same object while it says the same. */
	const describe = (row: GridRow) => {
		if (!config.lookup) return;

		// while its value is typed, the cell still says what the row had
		const shown = typed?.id === row.id ? typed : row;
		const known = described.get(shown);
		const version = lookups.version();

		if (known?.version === version) return known.view;

		const next = lookupOf(shown);
		const view =
			known && isSameLookup(known.view, next) ? known.view : next;

		described.set(shown, { version, view });

		return view;
	};

	const core = {
		apply,
		blankRow,
		lookups,
		makeRow,
		remember,
		withoutErrors,
		columns: () => columns,
		config: () => config,
		keys: () => keys,
		state: () => state,
	};

	const store = {
		...createEdits(core),
		/** How many changes of several rows there were: what hangs from a cell closes at each. */
		bulk: () => bulk,
		canRedo: () => history.canRedo(),
		canUndo: () => history.canUndo(),
		columns: () => columns,
		count: () => state.rows.length,
		focus: () => state.focus,
		isEditing: () => history.isEditing(),
		isMulti: () => isMultiRange(rangeOf(state.selection)),
		keys: () => keys,
		lookupColumn: () => config.lookup?.column,
		range: () => rangeOf(state.selection),
		readRows: () => readRows(state.rows, columns, state.defaults),
		redo: () => store.travel('redo'),
		revealed: () => state.reveal,
		rows: () => state.rows,
		selection: () => state.selection,
		totals: () => derive().totals,
		undo: () => store.travel('undo'),
		/**
		 * More empty rows at the end, as many as the grid still takes.
		 *
		 * @param count - how many are asked for
		 */
		addRows: (count: number) => {
			const added = Math.min(count, config.maxRows - state.rows.length);

			if (added <= 0) return;

			apply([...state.rows, ...Array.from({ length: added }, blankRow)]);
		},
		/**
		 * A value chosen in a cell (a select): typed and confirmed at once.
		 *
		 * @param index - the row
		 * @param key - the column
		 * @param value - the option chosen
		 */
		choose: (index: number, key: string, value: string) => {
			store.type(index, key, value);
			store.commit(index, key, true);
		},
		/**
		 * Confirms the cell (the focus left it, or a key moved on): what was typed takes
		 * the form of its column, becomes one step of the history and is told.
		 *
		 * @param index - the row
		 * @param key - the column
		 * @param isAsked - a key confirmed it: its value takes its form even when untouched
		 */
		commit: (index: number, key: string, isAsked = false) => {
			if (!isAsked && !isPending) return;

			const transform = columns.find(
				(column) => column.key === key,
			)?.transform;
			const value = state.rows[index]?.cells[key];

			if (transform && value !== undefined && transform(value) !== value)
				store.type(index, key, transform(value));

			const wasTyped = typed !== undefined;
			const row = state.rows[index];

			typed = undefined;

			// a lookup that failed is asked again when its cell is confirmed
			if (row && config.lookup?.column === key)
				lookups.retry(row.cells[key].trim());

			if (!isPending) {
				if (wasTyped) emit();

				return;
			}

			isPending = false;
			history.commitEdit();
			emit();
			config.onChange?.();
		},
		/**
		 * Takes what the grid was given again: other columns, other limits.
		 *
		 * @param next - the columns, the limits and what the grid tells
		 */
		configure: (next: GridConfig) => {
			const previous = config;

			config = next;

			if (
				next.columns === previous.columns &&
				next.lookup === previous.lookup
			)
				return;

			columns = toGridColumns(next.columns);
			views = new WeakMap();
			described = new WeakMap();
			derived = undefined;

			const nextKeys = columns.map(({ key }) => key);

			if (!isSameList(keys, nextKeys)) {
				keys = nextKeys;
				blank = blankCells(keys);
				history.forget();
				state = {
					...state,
					selection: null,
					rows: state.rows.map((row) =>
						toGridRow(
							row.id,
							Object.fromEntries(
								keys.map((key) => [key, row.cells[key] ?? '']),
							),
							row.source,
						),
					),
				};
			}

			emit();
		},
		/** The grid is in the page. */
		connect: () => {
			lookups.connect();
		},
		/** The corner of the selection the fill handle sits on, as `bottom:right`; empty without one. */
		corner: () => {
			const range = rangeOf(state.selection);

			return range ? `${range.bottom}:${range.right}` : '';
		},
		/** The grid left the page: what it was asking is dropped. */
		disconnect: () => {
			lookups.disconnect();
		},
		/** The grid back to its empty rows, told as a change. */
		empty: () => {
			store.setRows([]);
			config.onChange?.();
		},
		/**
		 * A value in a column of every row with data; for a column that inherits, also
		 * the value the typed rows without one take.
		 *
		 * @param key - the column
		 * @param value - the value
		 */
		fill: (key: string, value: string) => {
			remember();

			const isInherited = columns.some(
				(column) => column.key === key && column.inherit,
			);

			apply(
				state.rows.map((row) =>
					row.isEmpty
						? row
						: toGridRow(
								row.id,
								{ ...row.cells, [key]: value },
								row.source,
							),
				),
				{
					tell: true,
					defaults: isInherited
						? { ...state.defaults, [key]: value }
						: state.defaults,
				},
			);
		},
		/** The columns selected whole (every row), as `left:right`; empty when none is. */
		headMark: () => {
			const range = rangeOf(state.selection);
			const isWhole =
				range?.top === 0 && range.bottom === state.rows.length - 1;

			return range && isWhole ? `${range.left}:${range.right}` : '';
		},
		/**
		 * Marks the rows that are wrong, by their grid row or by where they came from;
		 * every other mark goes.
		 *
		 * @param errors - the rows and what is wrong with each
		 */
		markErrors: (errors: readonly EditableGridError[]) => {
			const marks = new Map<number, string>();
			const bySource = sourceFinder(state.rows);

			for (const error of errors) {
				const target = error.source
					? bySource(error.source)
					: state.rows[Number(error.row) - 1];

				if (target) marks.set(target.id, error.message);
			}

			// not a change of the rows: what is being typed, and its suggestions, go on
			state = { ...state, errors: marks.size > 0 ? marks : NO_ERRORS };
			emit();
		},
		/**
		 * What a row draws of the selection, as one number (see `rowMask`).
		 *
		 * @param index - the row
		 *
		 * @returns its mask
		 */
		maskOf: (index: number) =>
			rowMask(rangeOf(state.selection), state.preview, index),
		/** The row of each end of the selection: they stay in the page wherever the scroll is. */
		pinned: () =>
			`${state.selection?.anchor.row ?? ''}:${state.selection?.focus.row ?? ''}`,
		/**
		 * Says what a value of the lookup column is, known without asking.
		 *
		 * @param value - the value
		 * @param text - its text, or `null` when nothing has it
		 */
		prefillLookup: (value: string, text: string | null) => {
			lookups.set(value, text);
		},
		/**
		 * Asks the focus for the active cell.
		 *
		 * @param preventScroll - without scrolling to it
		 */
		refocus: (preventScroll = false) => {
			state = { ...state, focus: { preventScroll, tick: ++tick } };
			emit();
		},
		/** Asks the cell at the far end of the selection into sight (Shift and an arrow took it there). */
		reveal: () => {
			state = { ...state, reveal: state.reveal + 1 };
			emit();
		},
		/**
		 * Selects from the anchor (the active cell) to the focus.
		 *
		 * @param anchor - the active cell
		 * @param focus - where the selection reaches; default, the same cell
		 */
		select: (anchor: GridCell, focus: GridCell = anchor) => {
			const selection = clampSelection(
				{ anchor, focus },
				state.rows.length,
			);

			if (selection === state.selection) return;

			state = { ...state, selection };
			emit();
		},
		/**
		 * The rows a drag of the fill handle would fill, drawn dashed.
		 *
		 * @param preview - the first and the last, or nothing
		 */
		setPreview: (preview: GridSpan | null) => {
			if (
				preview?.[0] === state.preview?.[0] &&
				preview?.[1] === state.preview?.[1]
			)
				return;

			state = { ...state, preview };
			emit();
		},
		/**
		 * The rows of the grid, from outside (a draft, a file): the history is forgotten.
		 *
		 * @param input - the rows; without any, the grid is empty again
		 */
		setRows: (input: readonly EditableGridInputRow[] = []) => {
			const rows = placeRows(input, keys, config.maxRows, makeRow);
			const missing = Math.max(config.emptyRows - rows.length, 1);

			for (let index = 0; index < missing; index++) rows.push(blankRow());

			history.forget();
			isPending = false;
			typed = undefined;
			lookups.retry();
			apply(rows, { errors: NO_ERRORS, selection: null });
		},
		/**
		 * The list of suggestions open on a cell, or none.
		 *
		 * @param suggesting - the cell, its list and the option the arrows are on
		 */
		setSuggesting: (suggesting: GridSuggesting | null) => {
			if (suggesting === state.suggesting) return;

			state = { ...state, suggesting };
			emit();
		},
		subscribe: (listener: () => void) => {
			listeners.add(listener);

			return () => {
				listeners.delete(listener);
			};
		},
		/**
		 * Goes one step of the history back or forth.
		 *
		 * @param direction - undo or redo
		 *
		 * @returns whether there was a step that way
		 */
		travel: (direction: 'redo' | 'undo') => {
			const wasTyped = typed !== undefined;
			const taken = history.travel(direction, photo);

			isPending = false;
			typed = undefined;

			if (!taken) {
				if (wasTyped) emit();

				return false;
			}

			lookups.retry();
			apply(taken.rows, {
				defaults: taken.defaults,
				// the marks are not kept: a validation draws them again
				errors: NO_ERRORS,
				refocus: true,
				selection: taken.selection,
				tell: true,
			});

			return true;
		},
		/**
		 * Stores what is typed in a cell, without telling yet: the row is being fixed, so
		 * its mark goes, and the grid of before is kept as the step to undo.
		 *
		 * @param index - the row
		 * @param key - the column
		 * @param value - the text of the cell now
		 */
		type: (index: number, key: string, value: string) => {
			const row = state.rows[index];

			if (!row || row.cells[key] === value) return;

			history.startEdit(photo());

			if (config.lookup?.column === key) typed ??= row;

			isPending = true;

			const rows = [...state.rows];

			rows[index] = toGridRow(
				row.id,
				{ ...row.cells, [key]: value },
				row.source,
			);
			state = { ...state, errors: withoutErrors([row.id]), rows };
			emit();
		},
		/**
		 * What a row draws: its cells, its hints, its mark and what its lookup cell says.
		 *
		 * @param index - the row
		 *
		 * @returns the same object while the row draws the same; nothing past the last row
		 */
		viewOf: (index: number): GridRowView | undefined => {
			const row = state.rows[index];

			if (!row) return;

			const view: GridRowView = {
				error: state.errors.get(row.id),
				hints: columns.map((column) => hintOf(row, index, column)),
				index,
				lookup: describe(row),
				row,
				suggesting:
					state.suggesting?.row === index
						? state.suggesting
						: undefined,
			};
			const known = views.get(row);

			if (
				known?.index === index &&
				known.error === view.error &&
				known.lookup === view.lookup &&
				known.suggesting === view.suggesting &&
				isSameList(known.hints, view.hints)
			)
				return known;

			views.set(row, view);

			return view;
		},
		/**
		 * A lookup cell shows a value: it is asked unless it is known.
		 *
		 * @param value - the value
		 *
		 * @returns what the cell calls when it stops showing it
		 */
		watchLookup: (value: string) =>
			config.lookup ? lookups.watch(value, config.lookup) : undefined,
	};

	store.setRows(initial);
	bulk = 0;

	return store;
};

export type GridStore = ReturnType<typeof createGridStore>;

/** What the changes of several rows (`createEdits`) take of the store. */
export interface GridCore {
	lookups: ReturnType<typeof createLookups>;
	apply: (rows: readonly GridRow[], change?: GridChange) => void;
	blankRow: () => GridRow;
	columns: () => readonly GridColumn[];
	config: () => GridConfig;
	keys: () => readonly string[];
	makeRow: (cells?: GridCells, source?: EditableGridSource) => GridRow;
	remember: () => void;
	withoutErrors: (ids: readonly number[]) => ReadonlyMap<number, string>;
	state: () => {
		readonly rows: readonly GridRow[];
		readonly selection: GridSelection | null;
	};
}
