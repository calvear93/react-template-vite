import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	ageOf,
	countFitting,
	isStuckAtTop,
	type PatientFlag,
	sortFlags,
} from './patient-banner.model.ts';

inChile();

const TODAY = '2026-12-07';

describe(ageOf, () => {
	test.each([
		['1990-03-15', TODAY, { months: 8, years: 36 }],
		['1990-12-07', TODAY, { months: 0, years: 36 }],
		['1990-12-08', TODAY, { months: 11, years: 35 }],
		['2026-04-20', TODAY, { months: 7, years: 0 }],
		['2026-11-30', TODAY, { months: 0, years: 0 }],
		// born on the 29th of February: a year is over on the 1st of March
		['2024-02-29', '2025-02-28', { months: 11, years: 0 }],
		['2024-02-29', '2025-03-01', { months: 0, years: 1 }],
	])('%s on %s is %o', (birth, today, age) => {
		expect(ageOf(birth, today)).toStrictEqual(age);
	});

	test.each([
		['', TODAY],
		['1990-02-30', TODAY],
		['2027-01-01', TODAY],
	])('is no age for «%s» on %s', (birth, today) => {
		expect(ageOf(birth, today)).toBeUndefined();
	});
});

describe(isStuckAtTop, () => {
	const entry = (ratio: number, top: number, clippedTop: number) =>
		({
			boundingClientRect: { top },
			intersectionRatio: ratio,
			intersectionRect: { top: clippedTop },
		}) as IntersectionObserverEntry;

	test('is stuck when its top edge is clipped', () => {
		expect(isStuckAtTop(entry(0.98, 99, 100))).toBe(true);
	});

	test('is not stuck when it is whole in sight', () => {
		expect(isStuckAtTop(entry(1, 100, 100))).toBe(false);
	});

	test('is not stuck when only its bottom is out of sight (under the fold)', () => {
		expect(isStuckAtTop(entry(0.5, 600, 600))).toBe(false);
	});
});

describe(sortFlags, () => {
	const flag = (
		label: string,
		kind: PatientFlag['kind'],
		severity?: PatientFlag['severity'],
	): PatientFlag => ({ kind, label, severity });

	test('puts a deceased first, then by severity, then by kind, then as given', () => {
		const flags = [
			flag('Otra', 'other'),
			flag('Riesgo social', 'risk', 'moderate'),
			flag('Caída', 'fall', 'high'),
			flag('Látex', 'allergy', 'low'),
			flag('Aislamiento', 'isolation', 'high'),
			flag('Penicilina', 'allergy', 'high'),
			flag('Fallecido', 'deceased'),
			flag('AINES', 'allergy', 'high'),
			flag('Riesgo vital', 'risk'),
		];

		expect(sortFlags(flags).map(({ label }) => label)).toStrictEqual([
			'Fallecido',
			'Penicilina',
			'AINES',
			'Aislamiento',
			'Caída',
			'Riesgo social',
			'Látex',
			'Riesgo vital',
			'Otra',
		]);
		// the list given is left as it was
		expect(flags[0].label).toBe('Otra');
	});

	test('is an empty list for no flags', () => {
		expect(sortFlags([])).toStrictEqual([]);
	});
});

describe(countFitting, () => {
	test.each([
		{ expected: 3, room: 320, why: 'all of them, with no count' },
		{ expected: 3, room: 316, why: 'all of them, to the pixel' },
		{ expected: 2, room: 300, why: 'two and the count' },
		{ expected: 1, room: 200, why: 'one and the count' },
		{ expected: 1, room: 60, why: 'the first one, even cut' },
		{ expected: 1, room: 0, why: 'the first one, with no room at all' },
	])('keeps $expected of three in $room px: $why', ({ expected, room }) => {
		expect(
			countFitting({ gap: 8, more: 40, room, widths: [100, 100, 100] }),
		).toBe(expected);
	});

	test('is nothing for no flags', () => {
		expect(countFitting({ gap: 8, more: 40, room: 0, widths: [] })).toBe(0);
	});
});
