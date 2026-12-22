import { dismissToast, UiProvider } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { AsyncExample } from './async.examples.tsx';

describe('async examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<UiProvider>
				<AsyncExample />
			</UiProvider>,
		);
	});

	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests

	test('shows each state of an area that loads', async () => {
		const area = within(
			screen.getByRole('region', { name: 'AsyncSection' }),
		);

		expect(area.getAllByRole('status')[0]).toHaveTextContent(
			'Loading leaves',
		);

		await userEvent.click(area.getByRole('radio', { name: 'Error' }));

		expect(area.getByRole('alert')).toHaveTextContent(
			'The leaves service does not answer.',
		);

		await userEvent.click(area.getByRole('radio', { name: 'With data' }));

		expect(area.getByText('2026-0042-7')).toBeInTheDocument();
	});
});
