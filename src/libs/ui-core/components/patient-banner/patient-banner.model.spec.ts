import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { ageOf, isStuckAtTop } from './patient-banner.model.ts';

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
