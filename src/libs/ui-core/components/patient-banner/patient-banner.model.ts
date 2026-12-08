import { isoDateParts } from '../../format/iso-date.ts';

/**
 * How old a person is on a day: whole years, and the months over them (what a
 * clinical screen says of a baby). A year is over on the day of the birthday; one
 * born on the 29th of February has it on the 1st of March in a common year.
 *
 * @example
 * ```ts
 * ageOf('1990-03-15', '2026-12-07'); // { years: 36, months: 8 }
 * ```
 *
 * @param birthDate - the date of birth, YYYY-MM-DD
 * @param today - the day to count to, YYYY-MM-DD
 *
 * @returns the years and months, or undefined when a date is not one or the birth is later
 */
export const ageOf = (birthDate: string, today: string) => {
	const birth = isoDateParts(birthDate);
	const day = isoDateParts(today);

	if (!birth || !day || birthDate > today) return;

	const [birthYear, birthMonth, birthDay] = birth;
	const [year, month, dayOfMonth] = day;
	// a month is over on its day: before it, the month counted last is not
	const total =
		(year - birthYear) * 12 +
		(month - birthMonth) -
		(dayOfMonth < birthDay ? 1 : 0);

	return { months: total % 12, years: Math.trunc(total / 12) };
};

/**
 * Whether a sticky banner is stuck at the top of what scrolls: it sits one pixel
 * over the edge (`inset-block-start: -1px`), so stuck, its top is clipped. A banner
 * clipped at its bottom only is under the fold, not stuck.
 *
 * @param entry - what the IntersectionObserver saw of the banner
 *
 * @returns whether it is stuck
 */
export const isStuckAtTop = (entry: IntersectionObserverEntry) =>
	entry.intersectionRatio < 1 &&
	entry.intersectionRect.top > entry.boundingClientRect.top;
