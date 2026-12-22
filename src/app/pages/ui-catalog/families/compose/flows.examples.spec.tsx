import { dismissToast, UiProvider } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	FormSectionsExample,
	LoadedDialogExample,
	RepeaterExample,
	WizardExample,
} from './flows.examples.tsx';

describe('flows examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<UiProvider>
				<FormSectionsExample />
				<RepeaterExample />
				<LoadedDialogExample />
				<WizardExample />
			</UiProvider>,
		);
	});

	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests

	test('says what is missing in each section of a form', async () => {
		const form = within(
			screen.getByRole('region', { name: 'FormSections' }),
		);

		await expect(
			form.findByRole('link', { name: /Accident.*2 fields missing/u }),
		).resolves.toHaveAttribute('href', '#report-accident');
	});

	test('adds a contact and moves the focus to it', async () => {
		const list = within(screen.getByRole('region', { name: 'Repeater' }));

		await userEvent.click(
			list.getByRole('button', { name: 'Add contact' }),
		);

		expect(
			list.getByRole('textbox', { name: 'Name of Contact 2' }),
		).toHaveFocus();
	});

	test('moves a contact up and says its new place', async () => {
		const list = within(screen.getByRole('region', { name: 'Repeater' }));

		await userEvent.click(
			list.getByRole('button', { name: 'Add contact' }),
		);
		await userEvent.type(
			list.getByRole('textbox', { name: 'Name of Contact 2' }),
			'Liam Smith',
		);
		await userEvent.click(
			list.getByRole('button', { name: 'Move up Contact 2' }),
		);

		expect(
			list.getByRole('textbox', { name: 'Name of Contact 1' }),
		).toHaveValue('Liam Smith');
		expect(
			list.getByRole('button', { name: 'Move down Contact 1' }),
		).toHaveFocus();
		expect(list.getByRole('status')).toHaveTextContent(
			'Contact 2 moved to place 1 of 2',
		);
	});

	test('goes back to a step from the Stepper of the request', async () => {
		const flow = within(screen.getByRole('region', { name: 'Wizard' }));

		await userEvent.type(
			flow.getByRole('textbox', { name: /Email of the worker/u }),
			'emma.johnson@company.com',
		);
		await userEvent.click(flow.getByRole('button', { name: 'Next' }));
		await userEvent.click(flow.getByRole('button', { name: /^Worker/u }));

		expect(
			flow.getByRole('heading', { level: 3, name: 'Worker' }),
		).toHaveFocus();
		expect(
			flow.getByRole('button', { name: /^Expenses/u }),
		).toBeInTheDocument();
	});

	test('goes through the steps of a refund request', async () => {
		const flow = within(screen.getByRole('region', { name: 'Wizard' }));

		await userEvent.click(flow.getByRole('button', { name: 'Next' }));

		expect(flow.getByText('Type the email')).toBeInTheDocument();

		await userEvent.type(
			flow.getByRole('textbox', { name: /Email of the worker/u }),
			'emma.johnson@company.com',
		);
		await userEvent.click(flow.getByRole('button', { name: 'Next' }));

		expect(
			flow.getByRole('heading', { level: 3, name: 'Expenses' }),
		).toHaveFocus();
	});

	test('waits for the data of a dialog before showing its fields', async () => {
		await userEvent.click(
			screen.getByRole('button', { name: 'Edit address' }),
		);

		const dialog = within(
			screen.getByRole('dialog', { name: 'Edit address' }),
		);

		expect(
			dialog.getByRole('button', { name: 'Save address' }),
		).toBeDisabled();
		await expect(
			dialog.findByRole('textbox', { name: 'City' }, { timeout: 2000 }),
		).resolves.toHaveValue('Springfield');
	});
});
