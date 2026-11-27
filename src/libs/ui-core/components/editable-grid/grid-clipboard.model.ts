import { type GridRow } from './editable-grid.model.ts';
import { type GridRange } from './grid-range.model.ts';

/**
 * Whether a text is a block (several cells or rows, as a spreadsheet copies them),
 * not a single value. One line break at its end does not make it one.
 *
 * @param text - what the clipboard holds
 *
 * @returns whether it has more than one cell
 */
export const isBlock = (text: string) =>
	/[\t\n]/u.test(text.replace(/\r?\n$/u, ''));

/**
 * The cells of a block copied from a spreadsheet: a line per row, a tab between
 * cells, each one trimmed.
 *
 * @param text - what the clipboard holds
 * @param limit - how many rows are taken at most: a huge block must not freeze the page
 *
 * @returns the rows of the block, and how many cells its widest row has
 */
export const parseBlock = (text: string, limit: number) => {
	const lines = text
		.replaceAll('\r', '')
		.replace(/\n$/u, '')
		.split('\n', Math.max(0, limit));
	let width = 0;

	const rows = lines.map((line) => {
		const cells = line.split('\t').map((cell) => cell.trim());

		width = Math.max(width, cells.length);

		return cells;
	});

	return { rows, width };
};

/**
 * The cells of a range as a spreadsheet takes them: a tab between cells, a line per
 * row. The empty rows at its end (a whole column) are left out.
 *
 * @param rows - the rows of the grid
 * @param keys - the keys of the columns
 * @param range - the rows and the columns to take
 *
 * @returns the text for the clipboard
 */
export const blockText = (
	rows: readonly GridRow[],
	keys: readonly string[],
	{ bottom, left, right, top }: GridRange,
) => {
	const taken = keys.slice(left, right + 1);
	const lines: string[] = [];

	for (let row = top; row <= bottom; row++)
		lines.push(taken.map((key) => rows[row]?.cells[key] ?? '').join('\t'));

	while (lines.length > 1 && !lines.at(-1)?.replaceAll('\t', '')) lines.pop();

	return lines.join('\n');
};
