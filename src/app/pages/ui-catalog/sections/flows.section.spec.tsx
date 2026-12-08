import { dismissToast, UiProvider } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { FlowsSection } from './flows.section.tsx';

describe(FlowsSection, () => {
	// hooks
	beforeEach(() => {
		render(
			<UiProvider>
				<FlowsSection />
			</UiProvider>,
		);
	});

	afterEach(() => {
		cleanup();
		dismissToast();
	});

	// tests
	test.each([
		'CountdownButton',
		'AsyncSection',
		'ActionBar',
		'SectionNav',
		'Repeater',
		'FormDialog with changes and data to load',
		'Wizard',
	])('has the example “%s”', (title) => {
		expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
	});

	test('counts down before the code can be sent again', () => {
		expect(
			within(
				screen.getByRole('region', { name: 'CountdownButton' }),
			).getByRole('button', {
				name: 'Resend in 0:30',
			}),
		).toHaveAttribute('aria-disabled', 'true');
	});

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

	test('puts the actions of a form in one bar', () => {
		expect(
			within(screen.getByRole('region', { name: 'ActionBar' })).getByRole(
				'group',
				{ name: 'Actions' },
			),
		).toHaveTextContent('Unsaved changes');
	});

	test('names the sections of a long form with their state', () => {
		expect(
			within(
				screen.getByRole('region', { name: 'SectionNav' }),
			).getByRole('link', {
				name: 'Accident (With errors)',
			}),
		).toHaveAttribute('href', '#flow-accident');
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
