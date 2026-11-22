import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockMatchMedia } from './match-media.mock.ts';
import { mockResizeObserver } from './resize-observer.mock.ts';

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('the mocks that replace a global', () => {
	test.each([
		{ mock: mockMatchMedia, name: 'matchMedia' },
		{ mock: mockResizeObserver, name: 'ResizeObserver' },
	])('$name puts back only its own global', ({ mock, name }) => {
		const before = Reflect.get(globalThis, name);
		const other = vi.fn();

		vi.stubGlobal('otherGlobal', other);
		const control = mock();

		expect(Reflect.get(globalThis, name)).not.toBe(before);
		control.restore();
		expect(Reflect.get(globalThis, name)).toBe(before);
		// the other stub of the test stays
		expect(Reflect.get(globalThis, 'otherGlobal')).toBe(other);
	});
});
