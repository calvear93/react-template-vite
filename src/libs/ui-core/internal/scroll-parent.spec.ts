import { afterEach, describe, expect, test } from 'vitest';
import { scrollParent } from './scroll-parent.ts';

const build = (html: string) => {
	document.body.innerHTML = html;

	return document.querySelector('#target');
};

describe(scrollParent, () => {
	// hooks
	afterEach(() => {
		document.body.innerHTML = '';
	});

	// tests
	test('finds the nearest ancestor that scrolls up and down', () => {
		const target = build(
			'<main id="main" style="overflow-y: auto"><div style="overflow-x: auto"><p id="target"></p></div></main>',
		);

		expect(scrollParent(target)).toBe(document.querySelector('#main'));
	});

	test('is the page when nothing scrolls it', () => {
		const target = build('<div><p id="target"></p></div>');

		expect(scrollParent(target)).toBeNull();
	});

	test('is the page for no element', () => {
		expect(scrollParent(null)).toBeNull();
	});
});
