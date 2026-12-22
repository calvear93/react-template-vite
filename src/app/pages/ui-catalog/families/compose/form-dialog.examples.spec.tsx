import { UiProvider } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { FormDialogExample } from './form-dialog.examples.tsx';

const ADD_WORKER = 'Add employee';

const click = (name: string) =>
	userEvent.click(screen.getByRole('button', { name }));

describe('form-dialog examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<UiProvider>
				<FormDialogExample />
			</UiProvider>,
		);
	});

	afterEach(cleanup);

	// tests

	test('keeps the form dialog open with the error of a save that fails', async () => {
		await click(ADD_WORKER);

		const dialog = within(screen.getByRole('dialog', { name: ADD_WORKER }));

		await userEvent.type(
			dialog.getByRole('textbox', { name: 'Name' }),
			'error',
		);
		await userEvent.click(dialog.getByRole('button', { name: ADD_WORKER }));

		await expect(
			dialog.findByRole('alert', {}, { timeout: 3000 }),
		).resolves.toHaveTextContent('The employee was not added');
	});

	test('saves the form, closes the dialog and confirms with a toast', async () => {
		await click(ADD_WORKER);

		const dialog = within(screen.getByRole('dialog', { name: ADD_WORKER }));

		await userEvent.type(
			dialog.getByRole('textbox', { name: 'Name' }),
			'Anna Schmidt',
		);
		await userEvent.click(dialog.getByRole('button', { name: ADD_WORKER }));

		await expect(
			screen.findByText('Employee added', {}, { timeout: 3000 }),
		).resolves.toBeInTheDocument();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});
});
