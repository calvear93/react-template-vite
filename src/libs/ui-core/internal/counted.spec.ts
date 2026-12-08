import { describe, expect, test } from 'vitest';
import { counted } from './counted.ts';

const ROWS = ['{count} row', '{count} rows'] as const;

describe(counted, () => {
	test.each([
		[1, 'en', '1 row'],
		[0, 'en', '0 rows'],
		[1200, 'en', '1,200 rows'],
		[12_000, 'es-CL', '12.000 rows'],
	])('%d in %s is «%s»', (count, locale, said) => {
		expect(counted(ROWS, count, locale)).toBe(said);
	});
});
