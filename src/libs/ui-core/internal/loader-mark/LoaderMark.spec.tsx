import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { SPINNER_VARIANTS } from '../../components/spinner/spinner.variants.ts';
import { LoaderMark } from './LoaderMark.tsx';

describe(LoaderMark, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test.each(SPINNER_VARIANTS)('draws «%s» as decoration', (variant) => {
		const { container } = render(<LoaderMark variant={variant} />);

		expect(container.innerHTML).toContain(`data-variant="${variant}"`);
		expect(container.innerHTML).toContain('data-tone="brand"');
		expect(container.innerHTML).toContain('aria-hidden="true"');
	});

	test('gives each pair of drops a filter of its own', () => {
		const { container } = render(
			<>
				<LoaderMark variant='drops' />
				<LoaderMark tone='current' variant='drops' />
			</>,
		);
		const markup = container.innerHTML;
		const ids = [
			...markup.matchAll(/<filter[^>]* id="(?<id>[^"]+)"/gu),
		].map(({ groups }) => groups?.id);
		const used = [
			...markup.matchAll(/--ui-loader-harden: url\(#(?<id>[^)]+)\)/gu),
		].map(({ groups }) => groups?.id);

		expect(new Set(ids).size).toBe(2);
		expect(used).toStrictEqual(ids);
	});
});
