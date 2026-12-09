import { type ReactNode } from 'react';
import { isoDateParts } from '../../format/iso-date.ts';
import { type IconName } from '../../icon/icon.registry.ts';
import { type Tone } from '../../internal/tone.ts';

/** A clinical alert of the patient, as data: the banner orders it, draws it and says it. */
export interface PatientFlag {
	/** What it is about: it decides the icon, and `deceased` goes first. */
	kind: 'allergy' | 'deceased' | 'fall' | 'isolation' | 'other' | 'risk';
	/** The alert in words, whole («Penicillin allergy»): the icon only supports it. */
	label: string;
	/** What to know about it (the reaction, since when), shown on hover, focus or tap. */
	detail?: ReactNode;
	/** How serious it is: its tone, its place in the list, and said in words. */
	severity?: 'high' | 'low' | 'moderate';
}

/** The icon of each kind of flag. */
export const FLAG_ICONS = {
	allergy: 'alert-triangle',
	deceased: 'user-x',
	fall: 'arrow-down-to-line',
	isolation: 'shield',
	other: 'info',
	risk: 'alert-circle',
} as const satisfies Record<PatientFlag['kind'], IconName>;

/** The tone of each severity; a flag without one is `neutral`. */
export const SEVERITY_TONES = {
	high: 'danger',
	low: 'info',
	moderate: 'warning',
} as const satisfies Record<NonNullable<PatientFlag['severity']>, Tone>;

/** The order of the severities, and of the kinds inside one. */
const SEVERITIES: readonly PatientFlag['severity'][] = [
	'high',
	'moderate',
	'low',
	undefined,
];
const KINDS: readonly PatientFlag['kind'][] = [
	'deceased',
	'allergy',
	'isolation',
	'fall',
	'risk',
	'other',
];

/** The place of a flag in the list: a deceased before any severity. */
const rankOf = ({ kind, severity }: PatientFlag) =>
	(kind === 'deceased' ? 0 : SEVERITIES.indexOf(severity) + 1) *
		KINDS.length +
	KINDS.indexOf(kind);

/**
 * The flags of a patient in the order the banner shows them: a `deceased` first,
 * then by severity (high, moderate, low, none), then by kind (allergy, isolation,
 * fall, risk, other); flags that tie stay as they were given.
 *
 * @example
 * ```ts
 * sortFlags([
 *   { kind: 'fall', label: 'Fall risk' },
 *   { kind: 'allergy', label: 'Alergia a penicilina', severity: 'high' },
 * ]); // the allergy, then the fall
 * ```
 *
 * @param flags - the flags, in any order
 *
 * @returns a new list, in order
 */
export const sortFlags = (flags: readonly PatientFlag[]) =>
	[...flags].sort((a, b) => rankOf(a) - rankOf(b));

/**
 * How many flags fit in one line: all of them when they do, otherwise the ones
 * that leave room for the count of the rest («+2»). The first one always stays,
 * even cut: a line of flags never shows a count alone.
 *
 * @example
 * ```ts
 * countFitting({ widths: [100, 100, 100], gap: 8, more: 40, room: 300 }); // 2
 * ```
 *
 * @param sizes - the width of each flag, of the gap between two, of the count, and the room there is, in px
 *
 * @returns how many flags to show
 */
export const countFitting = ({
	gap,
	more,
	room,
	widths,
}: {
	gap: number;
	more: number;
	room: number;
	widths: readonly number[];
}) => {
	const all = widths.reduce((sum, width) => sum + width, 0);

	if (all + gap * Math.max(0, widths.length - 1) <= room)
		return widths.length;

	let used = 0;
	let count = 0;

	for (const width of widths) {
		// every flag shown is followed by a gap: the next flag, or the count
		if (used + width + gap + more > room) break;

		used += width + gap;
		count += 1;
	}

	return Math.max(1, count);
};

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
