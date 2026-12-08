import { formatNumber } from '../format/number.ts';
import { type CountedText } from '../i18n/en.ts';
import { plural } from './plural.ts';

/**
 * A counted text of the kit with its count: the form its language has for that number, and
 * the number written as the locale writes it where the text says `{count}`.
 *
 * @example
 * ```ts
 * counted(['{count} row', '{count} rows'], 1200, 'en'); // '1,200 rows'
 * ```
 *
 * @param text - the text for one and the text for any other count
 * @param count - how many
 * @param locale - the locale (default: the current one)
 *
 * @returns the text, said
 */
export const counted = (text: CountedText, count: number, locale?: string) =>
	plural(count, text[0], text[1], locale).replace(
		'{count}',
		formatNumber(count, locale),
	);
