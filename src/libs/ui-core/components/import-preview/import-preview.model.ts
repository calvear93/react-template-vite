import { fold } from '../../internal/fold.ts';

/** A column an import expects: its title, and whether the file must have it. */
export interface ImportColumn {
	name: string;
	/** Default true: without it the file cannot be imported. */
	required?: boolean;
}

/** A title as a comparison sees it: no accents, no case, single spaces. */
const key = (title: string) => fold(title.trim().replaceAll(/\s+/gu, ' '));

/**
 * The columns of a file against those expected: the ones found (by their
 * expected name), the ones missing and the ones the file has that nobody asked
 * for. Titles match with accents, case and spaces aside («telefono» is
 * «Teléfono»).
 *
 * @param expected - the columns of the import, a text being a required one
 * @param headers - the titles of the file
 *
 * @returns found, missing (with whether each is required) and unexpected
 */
export const compareColumns = (
	expected: readonly (ImportColumn | string)[],
	headers: readonly string[],
) => {
	const columns = expected.map((column) =>
		typeof column === 'string'
			? { name: column, required: true }
			: { name: column.name, required: column.required ?? true },
	);
	const inFile = new Set(headers.map(key));
	const known = new Set(columns.map((column) => key(column.name)));

	return {
		missing: columns.filter((column) => !inFile.has(key(column.name))),
		found: columns
			.filter((column) => inFile.has(key(column.name)))
			.map((column) => column.name),
		unexpected: headers.filter(
			(header) => key(header) !== '' && !known.has(key(header)),
		),
	};
};
