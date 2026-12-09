import { type BadgeProps } from '../badge/Badge.tsx';

/** Where a row came from (the sheet and the line of a file): what tells it from a row typed in the grid. */
export type EditableGridSource = Readonly<Record<string, number | string>>;

/** A badge next to a text of the grid: a word and its tone. */
export interface EditableGridTag {
	text: string;
	tone?: BadgeProps['tone'];
}

/** What a cell offers while it is typed in. */
export interface EditableGridSuggestion {
	/** What the cell takes when it is chosen. */
	value: string;
	badge?: EditableGridTag;
	/** What it is, next to its value. */
	detail?: string;
	/** What the list shows instead of the value. */
	label?: string;
	/** What the lookup cell says of it (`null`: nothing has that value), known without asking. */
	lookup?: string | null;
}

export interface EditableGridSuggest<Key extends string = string> {
	/** `false` asks every time: a search whose answers change with what was picked. Default `true`. */
	cache?: boolean;
	/** How long the typing rests before it asks, in ms. Default 200. */
	delay?: number;
	/** How many characters before it asks. Default 1. */
	minLength?: number;
	/** The suggestions for a text; `signal` aborts when the person types on. */
	search: (
		text: string,
		context: { row: Readonly<Record<Key, string>>; signal: AbortSignal },
	) =>
		| Promise<readonly EditableGridSuggestion[]>
		| readonly EditableGridSuggestion[];
	onPick?: (item: EditableGridSuggestion) => void;
}

export interface EditableGridColumn<Key extends string = string> {
	key: Key;
	title: string;
	/** An empty cell of a row typed in the grid takes the value of the typed row above. */
	inherit?: boolean;
	/** Figures: at the end of the cell, with tabular digits. */
	numeric?: boolean;
	/** A select of these; a value out of them is shown as it is, marked as not allowed. */
	options?: readonly (string | { value: string; label?: string })[];
	/** The example shown in the first empty row. */
	placeholder?: string;
	/** What a cell offers while it is typed in. */
	suggest?: EditableGridSuggest<Key>;
	/**
	 * A CSS length: the column is exactly that wide. The columns without one share
	 * what the others leave: keep at least one of them, or the lookup column, without.
	 */
	width?: string;
	/** What is typed or pasted becomes this once the cell is left. */
	transform?: (value: string) => string;
}

export interface EditableGridLookup<Key extends string = string> {
	/** The column it describes. */
	column: Key;
	title: string;
	/** The column it follows. Default: the one it describes. */
	after?: Key;
	/** How many values are asked at once. Default 4. */
	concurrency?: number;
	/** A CSS length, as the one of a column. Default: what the columns leave. */
	width?: string;
	/** The text of a value, or nothing when no one has it; it may reject: the cell says it failed. */
	resolve: (value: string) => Promise<string | null | undefined>;
	/** What to say of a row without asking (a value that names something else); nothing otherwise. */
	describe?: (
		row: Readonly<Record<Key, string>>,
	) => { badge?: EditableGridTag; state?: string; text?: string } | undefined;
	/** Whether a value is worth asking. Default: any. */
	accepts?: (value: string) => boolean;
}

/**
 * The cells of a row by the key of their column. With the keys named
 * (`'code' | 'quantity'`) each is typed; without them a row holds anything, and what
 * it holds besides its cells (its grid row, its source) keeps its own type.
 */
type CellsOf<Key extends string, Value> = string extends Key
	? Record<string, unknown>
	: Record<Key, Value>;

/** A row given to the grid: its cells, the grid row it goes back to and where it came from. */
export type EditableGridInputRow<Key extends string = string> = Partial<
	CellsOf<Key, number | string | null>
> & { row?: number; source?: EditableGridSource };

/** A row with data read from the grid: its cells trimmed, the inherited ones filled. */
export type EditableGridRow<Key extends string = string> = CellsOf<
	Key,
	string
> & { gridRow: number; source?: EditableGridSource };

/**
 * Where an error says its row came from: as a server's JSON sends it, a key with no value may be
 * null; it names the rows that lack that key.
 */
export type EditableGridErrorSource = Readonly<
	Record<string, number | string | null | undefined>
>;

/** What is wrong with a row: by its grid row, or by where it came from. */
export type EditableGridError = { message: string } & (
	{ row: number; source?: undefined } | { source: EditableGridErrorSource }
);

/** The cells of a row, by the key of their column. */
export type GridCells = Readonly<Record<string, string>>;

/** A row of the grid: never changed, a new one takes its place (and its id). */
export interface GridRow {
	readonly id: number;
	readonly cells: GridCells;
	readonly isEmpty: boolean;
	readonly source?: EditableGridSource;
}

export interface GridOption {
	label: string;
	value: string;
}

/** A column as the grid reads it: its options always pairs of value and label. */
export interface GridColumn extends Omit<EditableGridColumn, 'options'> {
	options?: readonly GridOption[];
}

/**
 * The columns as the grid reads them.
 *
 * @param columns - the columns given
 *
 * @returns the same ones, their options as pairs
 */
export const toGridColumns = (
	columns: readonly EditableGridColumn[],
): GridColumn[] =>
	columns.map((column) => ({
		...column,
		options: column.options?.map((option) =>
			typeof option === 'object'
				? {
						label: option.label ?? String(option.value),
						value: String(option.value),
					}
				: { label: String(option), value: String(option) },
		),
	}));

/**
 * The cells of an empty row.
 *
 * @param keys - the keys of the columns
 *
 * @returns an empty text per key
 */
export const blankCells = (keys: readonly string[]): GridCells =>
	Object.fromEntries(keys.map((key) => [key, '']));

/**
 * A row of the grid.
 *
 * @param id - what tells it from the others, kept when its cells change
 * @param cells - its cells
 * @param source - where it came from, if it was not typed
 *
 * @returns the row, knowing whether it is empty
 */
export const toGridRow = (
	id: number,
	cells: GridCells,
	source?: EditableGridSource,
): GridRow => {
	let isEmpty = true;

	for (const key in cells) {
		if (cells[key].trim()) {
			isEmpty = false;
			break;
		}
	}

	return source ? { id, cells, isEmpty, source } : { id, cells, isEmpty };
};

/**
 * Whether the source of a row is the one an error names: the same value in every key
 * the error gives.
 *
 * @param source - the source of a row
 * @param wanted - the source of the error
 *
 * @returns whether they match
 */
export const isSameSource = (
	source: EditableGridSource | undefined,
	wanted: EditableGridSource,
) =>
	source !== undefined &&
	Object.entries(wanted).every(
		([key, value]) => String(source[key] ?? '') === String(value),
	);

/**
 * The rows given, as the grid holds them. A row typed in the grid goes back to its
 * grid row (`row`), the empty ones between them kept, so its errors land on it; the
 * rows with a source follow, and so does a row past `maxRows` or one whose place is
 * taken.
 *
 * @param input - the rows given
 * @param keys - the keys of the columns
 * @param maxRows - the highest grid row a row goes back to
 * @param make - makes a row of its cells and its source
 *
 * @returns the rows in their order
 */
export const placeRows = (
	input: readonly EditableGridInputRow[],
	keys: readonly string[],
	maxRows: number,
	make: (
		cells: GridCells | undefined,
		source?: EditableGridSource,
	) => GridRow,
) => {
	const placed: (GridRow | undefined)[] = [];
	const sourced: GridRow[] = [];

	for (const row of input) {
		const cells: Record<string, string> = {};

		for (const key of keys) {
			const value = (row as Record<string, unknown>)[key];

			cells[key] =
				value === undefined || value === null
					? ''
					: String(value as number | string);
		}

		const at = Number(row.row) - 1;
		const isPlaced =
			!row.source &&
			Number.isInteger(at) &&
			at >= 0 &&
			at < maxRows &&
			!placed[at];

		if (isPlaced) placed[at] = make(cells);
		else sourced.push(make(cells, row.source));
	}

	return [...Array.from(placed, (row) => row ?? make(undefined)), ...sourced];
};

/**
 * The value each row would take in each column that inherits: the last one typed
 * above it among the rows of the grid, or the default of the column. A row with a
 * source never inherits: what it lacks is missing, not another row's.
 *
 * @param rows - the rows
 * @param columns - the columns
 * @param defaults - the value a column takes before any typed row has one
 *
 * @returns per key of a column that inherits, the inherited value at each row
 */
export const inheritedValues = (
	rows: readonly GridRow[],
	columns: readonly GridColumn[],
	defaults: Readonly<Record<string, string>>,
) => {
	const values = new Map<string, string[]>();

	for (const { inherit, key } of columns) {
		if (!inherit) continue;

		const column: string[] = [];
		let carried = defaults[key] ?? '';

		for (const row of rows) {
			column.push(row.source ? '' : carried);

			if (!row.source && row.cells[key]) carried = row.cells[key];
		}

		values.set(key, column);
	}

	return values;
};

/** The cells of a row as the page reads them: trimmed, the empty ones of a column that inherits filled. */
const readCells = (
	row: GridRow,
	columns: readonly GridColumn[],
	carried: Readonly<Record<string, string>>,
) => {
	const cells: Record<string, string> = {};

	for (const { inherit, key } of columns) {
		const inherited = inherit && !row.source ? carried[key] : undefined;

		cells[key] = row.cells[key].trim() || (inherited ?? '');
	}

	return cells;
};

/**
 * The rows with data, as the page reads them: their cells trimmed, the empty cells of
 * a column that inherits filled from the typed row above, each with its grid row.
 *
 * @param rows - the rows
 * @param columns - the columns
 * @param defaults - the value a column that inherits takes before any typed row has one
 *
 * @returns the rows with data
 */
export const readRows = (
	rows: readonly GridRow[],
	columns: readonly GridColumn[],
	defaults: Readonly<Record<string, string>>,
) => {
	const result: EditableGridRow[] = [];
	const inheriting = columns.filter(({ inherit }) => inherit);
	const carried: Record<string, string> = { ...defaults };

	for (const [index, row] of rows.entries()) {
		// inherited only among the rows typed in the grid
		for (const { key } of row.source ? [] : inheriting) {
			const value = row.cells[key].trim();

			if (value) carried[key] = value;
		}

		if (row.isEmpty) continue;

		result.push({
			...readCells(row, columns, carried),
			gridRow: index + 1,
			...(row.source && { source: row.source }),
		} as EditableGridRow);
	}

	return result;
};
