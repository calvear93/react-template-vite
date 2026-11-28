import { isIsoYear } from '../calendar/period.model.ts';

/** As many digits as a year has. */
export const YEAR_DIGITS = 4;

/**
 * What is typed in a year field: its digits, without the spaces around them; a text
 * with something else is left as it is, for the field to say it is no year.
 *
 * @param text - what was typed or pasted
 *
 * @returns the digits typed so far
 */
export const maskTypedYear = (text: string) =>
	/^[\s\d]*$/u.test(text) ? text.replaceAll(/\s/gu, '') : text;

/**
 * A year as the field writes it.
 *
 * @param value - a YYYY text
 *
 * @returns the year, or '' when it is not one
 */
export const displayYear = (value: string | null | undefined) =>
	value && isIsoYear(value) ? value : '';

/**
 * What was typed as a year.
 *
 * @param text - the typed year
 *
 * @returns YYYY, or undefined when it is not four digits
 */
export const parseTypedYear = (text: string) => {
	const year = text.trim();

	return isIsoYear(year) ? year : undefined;
};
