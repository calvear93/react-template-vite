import { UiProvider } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	AlertDialogExample,
	DialogExample,
	DialogsExample,
	DrawerExample,
	HoverCardExample,
	UnsavedExample,
} from './dialogs.examples.tsx';

const DIALOGS = 'useDialogs: notice, choices and text';

const click = (name: string) =>
	userEvent.click(screen.getByRole('button', { name }));

describe('dialogs examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<UiProvider>
				<DialogExample />
				<AlertDialogExample />
				<DialogsExample />
				<DrawerExample />
				<HoverCardExample />
				<UnsavedExample />
			</UiProvider>,
		);
	});

	afterEach(cleanup);

	// tests

	test('opens the dialog and closes it from its footer', async () => {
		await click('View the details of the report');

		expect(
			screen.getByRole('dialog', { name: 'Report INC-2026-001482' }),
		).toBeInTheDocument();

		await click('Got it');

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('confirms the alert dialog with a toast', async () => {
		await click('Remove access');
		await userEvent.click(
			within(screen.getByRole('alertdialog')).getByRole('button', {
				name: 'Remove access',
			}),
		);

		expect(screen.getByText('Access removed')).toBeInTheDocument();
		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
	});

	test.each([
		{ button: 'Keep editing', says: 'Kept editing' },
		{ button: 'Leave without saving', says: 'Left without saving' },
	])('tells the answer of useConfirm: $says', async ({ button, says }) => {
		await click('Ask with useConfirm');
		await click(button);

		await expect(screen.findByText(says)).resolves.toBeInTheDocument();
	});

	test.each([
		{ closes: 'Apply filters', name: 'Filters', opens: 'Filters' },
		{ closes: 'Clear', name: 'Filters', opens: 'Filters' },
		{ closes: 'Close the panel', name: 'Menu', opens: 'Panel on the left' },
	])(
		'opens the drawer “$name” and closes it with “$closes”',
		async (drawer) => {
			await click(drawer.opens);

			const panel = screen.getByRole('dialog', { name: drawer.name });

			await userEvent.click(
				within(panel).getByRole('button', { name: drawer.closes }),
			);

			expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		},
	);

	test.each([
		{ asks: 'Show a notice', press: 'Got it', says: 'Notice read' },
		{
			asks: 'Choose an option',
			press: 'Save and leave',
			says: 'Saved and left',
		},
		{
			asks: 'Choose an option',
			press: 'Cancel',
			says: 'Kept editing',
		},
		{
			asks: 'Choose from a list',
			press: 'PDF Ready to print',
			says: 'Exported to PDF',
		},
		{ asks: 'Choose from a list', press: 'Cancel', says: 'Did not export' },
		{ asks: 'Ask for a text', press: 'Cancel', says: 'Did not reject' },
		{ asks: 'Delete the company', press: 'Cancel', says: 'Did not delete' },
	])('“$asks” answered with “$press” says “$says”', async (step) => {
		const example = within(
			screen.getByRole('region', {
				name: DIALOGS,
			}),
		);

		await userEvent.click(example.getByRole('button', { name: step.asks }));
		await click(step.press);

		expect(example.getByRole('status')).toHaveTextContent(step.says);
	});

	test('asks for a reason and for a text typed before what is irreversible', async () => {
		const example = within(
			screen.getByRole('region', {
				name: DIALOGS,
			}),
		);

		await userEvent.click(
			example.getByRole('button', { name: 'Ask for a text' }),
		);
		await userEvent.keyboard('Past the deadline');
		await click('Reject');

		expect(example.getByRole('status')).toHaveTextContent(
			'Reason: Past the deadline',
		);

		await userEvent.click(
			example.getByRole('button', { name: 'Delete the company' }),
		);
		await userEvent.keyboard('acme-0042');
		await click('Delete');

		expect(example.getByRole('status')).toHaveTextContent(
			'Company deleted',
		);
	});

	test('asks before leaving a form with changes', async () => {
		await userEvent.type(
			screen.getByRole('textbox', {
				name: 'Notes on the accident',
			}),
			'Fall in the warehouse',
		);
		await click('Back to the list');
		await userEvent.click(
			await screen.findByRole('button', { name: 'Keep editing' }),
		);

		await expect(
			screen.findByText('Kept editing'),
		).resolves.toBeInTheDocument();
	});
});
