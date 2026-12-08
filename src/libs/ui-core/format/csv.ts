import { byLocale } from './locale.ts';

/** A number as a spreadsheet of the language reads it: its decimal mark, no thousands. */
const numberFormat = byLocale(
	(locale) =>
		new Intl.NumberFormat(locale, {
			maximumFractionDigits: 20,
			useGrouping: false,
		}),
);

/**
 * The separator a spreadsheet of the locale reads as columns: `;` where the decimal mark is a
 * comma (Excel in Spanish, in German), `,` elsewhere.
 */
const separatorOf = (locale?: string): CsvSeparator =>
	numberFormat(locale).format(1.5).includes(',') ? ';' : ',';

/** What a spreadsheet runs as a formula when a cell starts with it. */
const FORMULA_START = /^[\t\r+\-=@]/u;

/** What can separate the fields of a line. */
type CsvSeparator = ',' | ';' | '\t';

const SEPARATORS: readonly CsvSeparator[] = [';', ',', '\t'];

/** The byte order mark: at the start of a file, it tells Excel the text is UTF-8. */
export const CSV_BOM = String.fromCodePoint(65_279); // U+FEFF

/** A column of a CSV: its title in the head and the value of a row. */
export interface CsvColumn<Row> {
	header: string;
	/**
	 * The value of the cell: a text as it is, a number with the decimal mark of the language,
	 * a date as its ISO text, nothing (`null`, `undefined`) as an empty cell, the rest as its
	 * text. Format it here to write it otherwise (`formatDate`, `formatRut`).
	 */
	value: (row: Row) => unknown;
}

export interface CsvOptions {
	/**
	 * A text that starts as a formula (`=`, `+`, `-`, `@`) gets a `'` before it, so a
	 * spreadsheet shows it rather than runs it. Default true.
	 */
	escapeFormulas?: boolean;
	/** The locale of its numbers and of its default separator (default: the current one). */
	locale?: string;
	/**
	 * Default: what a spreadsheet of the locale reads as columns, `;` where the decimal mark is
	 * a comma (Excel in Spanish), `,` elsewhere.
	 */
	separator?: CsvSeparator;
}

const cellText = (
	value: unknown,
	escapeFormulas: boolean,
	locale: string | undefined,
) => {
	if (value === null || value === undefined) return '';
	if (typeof value === 'number') return numberFormat(locale).format(value);
	if (value instanceof Date) return value.toISOString();
	if (typeof value !== 'string') return String(value);

	return escapeFormulas && FORMULA_START.test(value) ? `'${value}` : value;
};

const quoted = (text: string, separator: string) =>
	text.includes(separator) || /[\n\r"]/u.test(text)
		? `"${text.replaceAll('"', '""')}"`
		: text;

/**
 * Rows as a CSV text (RFC 4180): a head with the titles, a line per row, lines
 * ended by CRLF, a field with the separator, a quote or a line break quoted.
 * The separator and the decimal mark of the locale by default (`;` and `1,5` in
 * Spanish, `,` and `1.5` in English): what a spreadsheet of that language opens
 * as columns and figures. A text that a spreadsheet would
 * run as a formula is kept a text.
 *
 * @example
 * ```ts
 * const csv = toCsv(reports, [
 *   { header: 'Folio', value: (report) => report.folio },
 *   { header: 'Date', value: (report) => formatDate(report.date) },
 * ]);
 * downloadCsv('reports', csv);
 * ```
 *
 * @param rows - the rows
 * @param columns - the columns, in order
 * @param options - the locale, the separator, and whether formulas are kept texts
 *
 * @returns the CSV text, without a BOM
 */
export const toCsv = <Row>(
	rows: readonly Row[],
	columns: readonly CsvColumn<Row>[],
	{
		escapeFormulas = true,
		locale,
		separator = separatorOf(locale),
	}: CsvOptions = {},
) => {
	const line = (cells: readonly string[]) =>
		cells.map((cell) => quoted(cell, separator)).join(separator);

	return [
		line(columns.map((column) => column.header)),
		...rows.map((row) =>
			line(
				columns.map((column) =>
					cellText(column.value(row), escapeFormulas, locale),
				),
			),
		),
	].join('\r\n');
};

/**
 * Downloads a CSV text as a file: UTF-8 with its BOM, so Excel reads the accents.
 *
 * @param filename - the name of the file; `.csv` is added when it lacks it
 * @param csv - the text (`toCsv`)
 */
export const downloadCsv = (filename: string, csv: string) => {
	const url = URL.createObjectURL(
		new Blob([CSV_BOM, csv], { type: 'text/csv;charset=utf-8' }),
	);
	const link = document.createElement('a');

	link.download = /\.csv$/iu.test(filename) ? filename : `${filename}.csv`;
	link.href = url;
	link.click();
	// a URL taken away at once may cancel the download in some browsers
	setTimeout(() => URL.revokeObjectURL(url), 0);
};

/** A CSV read: its separator, the titles of its head and the cells of each row. */
export interface ParsedCsv {
	headers: string[];
	/** The cells of each line after the head, as many as it has; blank lines left out. */
	rows: string[][];
	separator: CsvSeparator;
}

/** The separator of a text: the one its first line has most of, outside quotes. */
const sniff = (text: string): CsvSeparator => {
	const counts = new Map<string, number>();
	let isQuoted = false;

	for (const char of text) {
		if (char === '"') isQuoted = !isQuoted;
		else if (!isQuoted && (char === '\n' || char === '\r')) break;
		else if (!isQuoted) counts.set(char, (counts.get(char) ?? 0) + 1);
	}

	return SEPARATORS.reduce((best, candidate) =>
		(counts.get(candidate) ?? 0) > (counts.get(best) ?? 0)
			? candidate
			: best,
	);
};

/** Splits a text into lines of fields, as RFC 4180 quotes them. */
const splitLines = (text: string, separator: string) => {
	const lines: string[][] = [];
	let line: string[] = [];
	let field = '';
	let isQuoted = false;
	let index = 0;

	const endField = () => {
		line.push(field);
		field = '';
	};
	const endLine = () => {
		endField();
		lines.push(line);
		line = [];
	};

	/** A character inside quotes: a doubled quote is one, a lone one closes them. */
	const readQuoted = (char: string) => {
		if (char !== '"') field += char;
		else if (text[index + 1] === '"') {
			field += '"';
			index += 1;
		} else isQuoted = false;
	};

	/** A character outside quotes: a quote opens them, a separator or a line break ends. */
	const readPlain = (char: string) => {
		switch (char) {
			case '"': {
				isQuoted = true;
				break;
			}
			case separator: {
				endField();
				break;
			}
			case '\n':
			case '\r': {
				// CRLF is one line break
				if (char === '\r' && text[index + 1] === '\n') index += 1;
				endLine();

				break;
			}
			default:
				field += char;
		}
	};

	for (; index < text.length; index += 1)
		if (isQuoted) readQuoted(text[index]);
		else readPlain(text[index]);

	if (field !== '' || line.length > 0) endLine();

	return lines.filter((cells) => cells.length > 1 || cells[0] !== '');
};

/**
 * Reads a CSV text (RFC 4180): quoted fields with separators, doubled quotes and
 * line breaks inside, CRLF or LF, a BOM at its start. The separator is the one
 * its first line has most of (`;`, `,` or a tab) unless given. The first line is
 * the head, its titles trimmed; blank lines are left out. Nothing is validated:
 * that is for the app (and `ImportPreview` shows it).
 *
 * @example
 * ```ts
 * const { headers, rows } = parseCsv(await file.text());
 * ```
 *
 * @param text - the content of the file
 * @param options - the separator, when it is known
 *
 * @returns the separator, the head and the rows
 */
export const parseCsv = (
	text: string,
	{ separator }: { separator?: CsvSeparator } = {},
): ParsedCsv => {
	const content = text.startsWith(CSV_BOM)
		? text.slice(CSV_BOM.length)
		: text;
	const found = separator ?? sniff(content);
	const [head = [], ...rows] = splitLines(content, found);

	return {
		headers: head.map((title) => title.trim()),
		rows,
		separator: found,
	};
};
