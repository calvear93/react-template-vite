import { describe, expect, test } from 'vitest';
import {
	loadingMessages,
	loadingText,
	nextLoadingChange,
} from './loading.model.ts';

const MESSAGES = loadingMessages(['First', 'Second', 'Third']);

const OWN = [
	{ after: 3000, text: 'Three' },
	{ after: 1000, text: 'One' },
];

describe(loadingMessages, () => {
	test('gives each text its time', () => {
		expect(MESSAGES).toStrictEqual([
			{ after: 4000, text: 'First' },
			{ after: 10_000, text: 'Second' },
			{ after: 20_000, text: 'Third' },
		]);
	});

	test('takes as many texts as there are times', () => {
		expect(loadingMessages(['First'])).toStrictEqual([
			{ after: 4000, text: 'First' },
		]);
		expect(loadingMessages(['1', '2', '3', '4'])).toHaveLength(3);
		expect(loadingMessages([])).toStrictEqual([]);
	});
});

describe(loadingText, () => {
	test.each([
		{ elapsed: 0, text: 'Loading orders' },
		{ elapsed: 3999, text: 'Loading orders' },
		{ elapsed: 4000, text: 'First' },
		{ elapsed: 10_000, text: 'Second' },
		{ elapsed: 20_000, text: 'Third' },
		{ elapsed: 600_000, text: 'Third' },
	])('after $elapsed ms says «$text»', ({ elapsed, text }) => {
		expect(loadingText('Loading orders', elapsed, MESSAGES)).toBe(text);
	});

	test('says the messages given, whatever their order', () => {
		expect(loadingText('Loading', 999, OWN)).toBe('Loading');
		expect(loadingText('Loading', 1000, OWN)).toBe('One');
		expect(loadingText('Loading', 5000, OWN)).toBe('Three');
	});

	test('keeps the label with no messages', () => {
		expect(loadingText('Loading', 60_000, [])).toBe('Loading');
	});
});

describe(nextLoadingChange, () => {
	test.each([
		{ elapsed: 0, wait: 4000 },
		{ elapsed: 3990, wait: 10 },
		{ elapsed: 4000, wait: 6000 },
		{ elapsed: 19_999, wait: 1 },
		{ elapsed: 20_000, wait: undefined },
	])('after $elapsed ms waits $wait', ({ elapsed, wait }) => {
		expect(nextLoadingChange(elapsed, MESSAGES)).toBe(wait);
	});

	test('waits for the nearest of the messages given', () => {
		expect(nextLoadingChange(0, OWN)).toBe(1000);
		expect(nextLoadingChange(1000, OWN)).toBe(2000);
		expect(nextLoadingChange(0, [])).toBeUndefined();
	});
});
