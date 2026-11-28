import {
	displayIsoDate,
	isoDateParts,
	maskPastedDate,
	maskTypedDate,
	parseTypedDate,
	todayIso,
} from '../../format/iso-date.ts';
import {
	maskTypedTime,
	nowTime,
	parseTypedTime,
	timeParts,
} from '../../format/time.ts';

/** As many digits as a date and a time have: eight of the date, four of the time. */
export const DATE_TIME_DIGITS = 12;

const digitsOf = (text: string) => text.replaceAll(/\D/gu, '');

/**
 * A text cut where the person put a space between the date and the time: what is
 * before the first space after the date begins, and what follows it (spaces after it
 * dropped). Cut by hand: a pattern of spaces on both sides of one would backtrack.
 *
 * @param text - the text of the field
 *
 * @returns the date and the time as written, and where the time starts; none
 *   without a space between them, or with one inside the time
 */
const splitAtSpace = (text: string) => {
	const lead = text.length - text.trimStart().length;
	const gap = text.slice(lead).search(/\s/u);

	if (gap <= 0) return;

	const rest = text.slice(lead + gap);
	const offset = lead + gap + rest.length - rest.trimStart().length;
	const time = text.slice(offset);

	if (/\s/u.test(time.trimEnd())) return;

	return { date: text.slice(0, lead + gap), offset, time };
};

/**
 * What is typed in a date and time field, shaped as the locale writes a date and then
 * hh:mm while it is typed: the separators, the space and the colon go in by themselves. A date and a time
 * the person wrote apart («05-11-2026 9:30») keep their parts, so an hour of one
 * digit gets its zero as `maskTypedTime` gives it; `inserted` (where what was just
 * typed is) keeps a digit taken away from getting a zero in its place. A text that is
 * no date and time is left as typed.
 *
 * @example
 * ```ts
 * maskTypedDateTime('051120260930', undefined, 'es-CL'); // '05-11-2026 09:30'
 * maskTypedDateTime('11/05/2026 9:', undefined, 'en-US'); // '11/05/2026 09'
 * ```
 *
 * @param text - what was typed or pasted
 * @param inserted - where what was just typed or pasted starts and ends
 * @param locale - the locale (default: the current one)
 *
 * @returns the text as a date and a time so far
 */
export const maskTypedDateTime = (
	text: string,
	inserted?: { end: number; start: number },
	locale?: string,
) => {
	if (!/^[\s\d\-./:]*$/u.test(text)) return text;

	const split = splitAtSpace(text);

	// a whole date, then the time apart: each part is shaped by itself
	if (split && digitsOf(split.date).length === 8) {
		const { offset } = split;
		const time = maskTypedTime(
			split.time,
			inserted && {
				end: inserted.end - offset,
				start: inserted.start - offset,
			},
		);
		const date = maskTypedDate(split.date, locale);

		return time ? `${date} ${time}` : date;
	}

	const digits = digitsOf(text);
	const date = maskTypedDate(digits.slice(0, 8), locale);
	const time = [digits.slice(8, 10), digits.slice(10)]
		.filter(Boolean)
		.join(':');

	return time ? `${date} ${time}` : date;
};

/**
 * What was typed as a date and a time.
 *
 * @example
 * ```ts
 * parseTypedDateTime('05-11-2026 09:30', 'es-CL'); // '2026-11-05T09:30'
 * ```
 *
 * @param text - the typed date and time
 * @param locale - the locale (default: the current one)
 *
 * @returns `YYYY-MM-DDTHH:mm`, or undefined when it is not a complete, real one
 */
export const parseTypedDateTime = (text: string, locale?: string) => {
	const digits = digitsOf(maskTypedDateTime(text, undefined, locale));

	if (digits.length !== DATE_TIME_DIGITS) return;

	const date = parseTypedDate(digits.slice(0, 8), locale);
	const time = parseTypedTime(digits.slice(8));

	return date && time ? `${date}T${time}` : undefined;
};

/**
 * The date and the time of a `YYYY-MM-DDTHH:mm` value.
 *
 * @param value - the value
 *
 * @returns its parts, or undefined when it is not a real date and time
 */
export const isoDateTimeParts = (value: string | null | undefined) => {
	const match = /^(?<date>\d{4}-\d{2}-\d{2})T(?<time>\d{2}:\d{2})$/u.exec(
		value ?? '',
	)?.groups;

	return match && isoDateParts(match.date) && timeParts(match.time)
		? { date: match.date, time: match.time }
		: undefined;
};

/**
 * A `YYYY-MM-DDTHH:mm` value as people type it: the date as the locale writes it.
 *
 * @param value - the value
 * @param locale - the locale (default: the current one)
 *
 * @returns the date and hh:mm, or '' when it is not a date and a time
 */
export const displayIsoDateTime = (
	value: string | null | undefined,
	locale?: string,
) => {
	const parts = isoDateTimeParts(value);

	return parts ? `${displayIsoDate(parts.date, locale)} ${parts.time}` : '';
};

/** The time at the end of a date and a time written whole, its seconds dropped. */
const WRITTEN_TIME = /(?<time>\d{1,2}[.:]\d{2})(?::\d{2})?$/u;

/** What is before a time, without the spaces or the `T` that set it apart. */
const beforeTime = (text: string) => {
	let end = text.length;

	while (end > 0 && /[\sT]/u.test(text.charAt(end - 1))) end -= 1;

	return end < text.length ? text.slice(0, end) : undefined;
};

/**
 * A date and a time pasted whole, as the field shows them: «11/5/2026 9:30»,
 * «2026-11-05T14:30» (seconds dropped). A date alone is the date, its time still to
 * be typed.
 *
 * @param text - what was pasted
 * @param locale - the locale (default: the current one)
 *
 * @returns the date and the time (or the date alone) as the field writes them, or
 *   undefined when it is not a date and a time written whole
 */
export const maskPastedDateTime = (text: string, locale?: string) => {
	const written = text.trim();
	const match = WRITTEN_TIME.exec(written);
	const before = match && beforeTime(written.slice(0, match.index));

	if (!match || !before) return maskPastedDate(written, locale);

	const date = maskPastedDate(before, locale);
	const time = parseTypedTime(match.groups?.time ?? '');

	return date && time ? `${date} ${time}` : undefined;
};

/**
 * The day and the time it is now, in the time zone of the app.
 *
 * @param now - the instant; now by default
 *
 * @returns `YYYY-MM-DDTHH:mm`
 */
export const nowIsoDateTime = (now: Date | number = Date.now()) =>
	`${todayIso(now)}T${nowTime(now)}`;

/**
 * What a field holds so far, part by part: the date once its eight digits are a
 * real date, the time once its four are a real time. The panel shows each part
 * picked, and keeps one when the other is picked.
 *
 * @param text - the text of the field
 * @param locale - the locale (default: the current one)
 *
 * @returns the date and the time it has, either missing
 */
export const draftOf = (
	text: string,
	locale?: string,
): { date?: string; time?: string } => {
	const digits = digitsOf(maskTypedDateTime(text, undefined, locale));
	const date =
		digits.length >= 8
			? parseTypedDate(digits.slice(0, 8), locale)
			: undefined;
	const time =
		digits.length === DATE_TIME_DIGITS
			? parseTypedTime(digits.slice(8))
			: undefined;

	return {
		...(date && { date }),
		...(time && { time }),
	};
};
