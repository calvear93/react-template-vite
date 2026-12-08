import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	formatCountdown,
	idlePhaseOf,
	nextCheckIn,
} from './idle-warning.model.ts';

inChile();

describe(idlePhaseOf, () => {
	test.each([
		[120_000, 'active'],
		[60_001, 'active'],
		[60_000, 'warning'],
		[1, 'warning'],
		[0, 'expired'],
		[-500, 'expired'],
	])('%i ms left is %s', (left, phase) => {
		expect(idlePhaseOf(left, 60_000)).toBe(phase);
	});
});

describe(nextCheckIn, () => {
	test.each([
		[120_000, 60_000],
		[60_000, 1000],
		[59_400, 400],
		[999, 999],
	])('%i ms left looks again in %i ms', (left, wait) => {
		expect(nextCheckIn(left, 60_000)).toBe(wait);
	});
});

describe(formatCountdown, () => {
	test.each([
		[75, '1:15'],
		[60, '1:00'],
		[9, '0:09'],
		[8.2, '0:09'],
		[0, '0:00'],
		[-3, '0:00'],
	])('%d seconds read %s', (seconds, text) => {
		expect(formatCountdown(seconds)).toBe(text);
	});
});
