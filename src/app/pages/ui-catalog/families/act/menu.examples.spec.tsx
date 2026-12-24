import { ContextMenuHost, Toaster } from '#libs/ui-core';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	ContextMenuExample,
	DropdownMenuExample,
	MoreItemsExample,
} from './menu.examples.tsx';

describe('menu examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<DropdownMenuExample />
				<MoreItemsExample />
				<ContextMenuExample />
				<Toaster />
				<ContextMenuHost />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test.each([
		{ item: 'Edit', says: 'Edit record' },
		{ item: 'Duplicate', says: 'Duplicated' },
		{ item: 'Remove access', says: 'Access removed' },
	])('runs “$item” from the menu and confirms it', async ({ item, says }) => {
		await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
		await userEvent.click(screen.getByRole('menuitem', { name: item }));

		expect(screen.getByText(says)).toBeInTheDocument();
		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	test('shows more of a menu without closing it', async () => {
		await userEvent.click(screen.getByRole('button', { name: 'Branches' }));
		await userEvent.click(
			screen.getByRole('menuitem', { name: 'Show more' }),
		);

		expect(
			screen.getByRole('menuitem', { name: 'Porto' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('menuitem', { name: 'Show less' }),
		).toHaveFocus();
	});

	test('opens the menu of the right click and runs what is chosen', async () => {
		await userEvent.pointer({
			keys: '[MouseRight]',
			target: screen.getByRole('button', { name: 'Bed 204' }),
		});
		await userEvent.click(
			screen.getByRole('menuitem', { name: 'Block bed' }),
		);

		expect(screen.getByText('Bed blocked')).toBeInTheDocument();
		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	test('opens the account menu from its own trigger, with its header', async () => {
		await userEvent.click(
			screen.getByRole('button', { name: 'Anna Schmidt' }),
		);

		const menu = screen.getByRole('menu', {
			name: 'Account of Anna Schmidt',
		});

		expect(
			screen.getByText(/anna\.schmidt@example\.com/u),
		).toBeInTheDocument();
		expect(menu).not.toHaveTextContent('anna.schmidt@example.com');
		expect(
			within(menu).getByRole('group', { name: 'Preferences' }),
		).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');

		expect(screen.queryByRole('menu')).not.toBeInTheDocument();
	});

	test('lists links in the icon menu', async () => {
		await userEvent.click(
			screen.getByRole('button', { name: 'More actions of the record' }),
		);

		expect(
			screen.getByRole('menuitem', { name: 'Example site' }),
		).toHaveAttribute('target', '_blank');
	});
});
