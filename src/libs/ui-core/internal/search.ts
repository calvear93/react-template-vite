import { fold } from './fold.ts';

/**
 * The words of a search, without accents and in lower case: what every list of the
 * kit that filters as one types compares, so the same text finds the same things
 * in a select, a tree, a column filter and the command palette.
 *
 * @example
 * ```ts
 * searchWords('  Pérez JUAN '); // ['perez', 'juan']
 * ```
 *
 * @param query - what was typed
 *
 * @returns its words, folded; none for an empty search
 */
export const searchWords = (query: string): string[] =>
	fold(query).split(/\s+/u).filter(Boolean);

/**
 * Whether a text has every word of a search, in any order: «perez juan» finds
 * «Juan Pérez». No word at all matches everything.
 *
 * @param folded - the text searched, already folded (`fold`)
 * @param words - the words of the search (`searchWords`)
 *
 * @returns whether each word is somewhere in the text
 */
export const hasWords = (folded: string, words: readonly string[]) =>
	words.every((word) => folded.includes(word));
