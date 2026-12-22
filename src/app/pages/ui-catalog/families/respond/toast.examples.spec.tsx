import { UiProvider } from '#libs/ui-core';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { ToastExample } from './toast.examples.tsx';

const click = (name: string) =>
	userEvent.click(screen.getByRole('button', { name }));

describe('toast examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<UiProvider>
				<ToastExample />
			</UiProvider>,
		);
	});

	afterEach(cleanup);

	// tests

	test.each([
		{ button: 'Success', role: 'status', says: 'Changes saved' },
		{ button: 'Information', role: 'status', says: 'The link was copied' },
		{
			button: 'Warning (it stays)',
			role: 'status',
			says: 'Your session expires in 5 minutes',
		},
		{ button: 'Error', role: 'alert', says: 'It could not be sent' },
	])('shows the toast of “$button”', async ({ button, role, says }) => {
		await click(button);

		expect(
			screen
				.getAllByRole(role)
				.some((toast) => toast.textContent.includes(says)),
		).toBe(true);
	});
});
