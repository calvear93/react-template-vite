import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { PaletteExample } from './palette.examples.tsx';

describe(PaletteExample, () => {
	// hooks
	beforeEach(() => {
		render(<PaletteExample />);
	});

	afterEach(cleanup);

	// tests
	test('opens with its button and leaves the shortcut to the catalog', async () => {
		await userEvent.keyboard('{Control>}k{/Control}');

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		await userEvent.click(screen.getByRole('button', { name: 'Search' }));

		expect(
			screen.getByRole('option', { name: /UI catalog/u }),
		).toBeInTheDocument();
	});
});
