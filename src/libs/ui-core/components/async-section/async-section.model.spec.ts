import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { asyncStatus } from './async-section.model.ts';

inChile();

describe(asyncStatus, () => {
	// tests
	test('takes the status given over the flags', () => {
		expect(asyncStatus({ isLoading: true, status: 'ready' })).toBe('ready');
	});

	test('puts the error over the loading', () => {
		expect(asyncStatus({ error: new Error('x'), isLoading: true })).toBe(
			'error',
		);
	});

	test('puts the loading over the empty', () => {
		expect(asyncStatus({ isEmpty: true, isLoading: true })).toBe('loading');
	});

	test('is empty when the data came with nothing', () => {
		expect(asyncStatus({ isEmpty: true })).toBe('empty');
	});

	test.each([undefined, null, false])('reads %s as no error', (error) => {
		expect(asyncStatus({ error })).toBe('ready');
	});
});
