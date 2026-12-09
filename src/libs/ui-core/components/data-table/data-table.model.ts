import { isValidElement, type ReactNode } from 'react';

/** What identifies a row: the answer of `getRowId`. */
export type DataTableRowId = number | string;

export type DataTableDensity = 'comfortable' | 'compact';

/** What a table remembers of how the person left it. */
export interface DataTableView {
	density?: DataTableDensity;
	hidden?: string[];
}

/**
 * The text of what a cell or a title draws: its strings and numbers, in order,
 * whatever elements wrap them.
 *
 * @example
 * ```tsx
 * nodeText(<abbr title='Days of rest'>Days</abbr>); // 'Days'
 * ```
 *
 * @param node - what is drawn
 *
 * @returns its text
 */
export const nodeText = (node: ReactNode): string => {
	if (typeof node === 'string' || typeof node === 'number')
		return String(node);

	if (Array.isArray(node)) return node.map(nodeText).join('');

	if (isValidElement<{ children?: ReactNode }>(node))
		return nodeText(node.props.children);

	return '';
};

/**
 * The columns in sight: all of them (the same array) when none is hidden.
 *
 * @param columns - every column
 * @param hidden - the ids of the hidden ones
 *
 * @returns the columns that are not hidden
 */
export const visibleColumns = <Column extends { id: string }>(
	columns: readonly Column[],
	hidden: readonly string[],
) =>
	hidden.length === 0
		? columns
		: columns.filter((column) => !hidden.includes(column.id));

/**
 * The selection after some rows are selected or not: the ones it had, in their
 * order, then the new ones.
 *
 * @example
 * ```ts
 * withSelection([9, 1], [1, 2], true); // [9, 1, 2]
 * withSelection([9, 1], [1, 2], false); // [9]
 * ```
 *
 * @param selected - the ids selected so far
 * @param ids - the rows that change
 * @param isSelected - whether they end up selected
 *
 * @returns the new selection
 */
export const withSelection = (
	selected: readonly DataTableRowId[],
	ids: readonly DataTableRowId[],
	isSelected: boolean,
): DataTableRowId[] => {
	const changing = new Set(ids);

	if (!isSelected) return selected.filter((id) => !changing.has(id));

	const had = new Set(selected);

	return [...selected, ...ids.filter((id) => !had.has(id))];
};

/**
 * The rows between two of them, both included, in the order they are shown; only
 * the one pressed when the other is not in the page.
 *
 * @example
 * ```ts
 * rangeBetween([1, 2, 3, 4], 4, 2); // [2, 3, 4]
 * ```
 *
 * @param ids - the rows in the page, in order
 * @param from - the row pressed before
 * @param to - the row pressed now
 *
 * @returns the ids of the range
 */
export const rangeBetween = (
	ids: readonly DataTableRowId[],
	from: DataTableRowId | undefined,
	to: DataTableRowId,
) => {
	const start = from === undefined ? -1 : ids.indexOf(from);
	const end = ids.indexOf(to);

	if (start === -1 || end === -1) return [to];

	return ids.slice(Math.min(start, end), Math.max(start, end) + 1);
};

const isDensity = (value: unknown): value is DataTableDensity =>
	value === 'comfortable' || value === 'compact';

/**
 * The view kept under a key: what of it is a view (anything else is left out),
 * nothing when there is none or storage is blocked.
 *
 * @param key - the storage key, if the table remembers
 *
 * @returns the density and the hidden columns that were kept
 */
export const readView = (key: string | undefined): DataTableView => {
	if (!key) return {};

	try {
		const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');

		if (typeof stored !== 'object' || stored === null) return {};

		const { density, hidden } = stored as Record<string, unknown>;

		return {
			density: isDensity(density) ? density : undefined,
			hidden:
				Array.isArray(hidden) &&
				hidden.every((id) => typeof id === 'string')
					? (hidden as string[])
					: undefined,
		};
	} catch {
		// not JSON, or storage blocked (site data off by policy): the defaults
		return {};
	}
};

/**
 * Keeps the view under a key.
 *
 * @param key - the storage key, if the table remembers
 * @param view - the density and the hidden columns
 */
export const writeView = (
	key: string | undefined,
	view: Required<DataTableView>,
) => {
	if (!key) return;

	try {
		localStorage.setItem(key, JSON.stringify(view));
	} catch {
		// storage blocked: the view applies but is not remembered
	}
};
