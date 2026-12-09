import { byLocale } from '../../format/locale.ts';
import { fold } from '../../internal/fold.ts';
import { hasWords, searchWords } from '../../internal/search.ts';

/** The order of the language, numbers by their value («2» before «10»). */
const collator = byLocale(
	(locale) => new Intl.Collator(locale, { numeric: true }),
);

/** A value of a column as a filter compares it: its text, `''` when it has none. */
const textOf = (value: unknown) =>
	value === null || value === undefined ? '' : String(value);

/**
 * The distinct values of a column, the options of its filter: each once, in the
 * order of the language; a row without a value gives the empty text, last.
 *
 * @example
 * ```ts
 * columnValues(reports, (report) => report.state); // ['Closed', 'Open']
 * ```
 *
 * @param rows - the rows the column shows
 * @param read - the value of the column in a row
 *
 * @returns the values, sorted
 */
export const columnValues = <Row>(
	rows: readonly Row[],
	read: (row: Row) => unknown,
) => {
	const values = [...new Set(rows.map((row) => textOf(read(row))))].filter(
		(value) => value !== '',
	);

	values.sort(collator().compare);

	return rows.some((row) => textOf(read(row)) === '')
		? [...values, '']
		: values;
};

/**
 * Whether a value passes a column filter: every value does while none is chosen.
 *
 * @param value - the value of the column in a row
 * @param selected - the values chosen in its filter
 *
 * @returns whether the row stays
 */
export const matchesColumnFilter = (
	value: unknown,
	selected: readonly string[],
) => selected.length === 0 || selected.includes(textOf(value));

/** An option of a ColumnFilter: a value and what it shows. */
export interface ColumnFilterOption {
	label: string;
	value: string;
}

/**
 * The options of a filter as objects: a text is its own label.
 *
 * @param options - texts or options
 *
 * @returns the options
 */
export const toColumnFilterOptions = (
	options: readonly (ColumnFilterOption | string)[],
): ColumnFilterOption[] =>
	options.map((option) =>
		typeof option === 'string' ? { label: option, value: option } : option,
	);

/** The label of each option, folded once: a search asks for it at every key. */
const FOLDS = new WeakMap<
	ColumnFilterOption,
	{ label: string; text: string }
>();

const foldedLabel = (option: ColumnFilterOption) => {
	const known = FOLDS.get(option);

	if (known?.label === option.label) return known.text;

	const text = fold(option.label);

	FOLDS.set(option, { label: option.label, text });

	return text;
};

/**
 * The options whose label has every word of what was searched, in any order,
 * accents and case aside: the same search as every list of the kit.
 *
 * @param options - the options of the filter
 * @param query - what was typed in its search
 *
 * @returns the options that match; all of them for an empty search
 */
export const searchOptions = (
	options: readonly ColumnFilterOption[],
	query: string,
) => {
	const words = searchWords(query);

	return words.length === 0
		? options
		: options.filter((option) => hasWords(foldedLabel(option), words));
};
