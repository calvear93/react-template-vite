import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { NativeFormExample } from './form.examples.tsx';

describe('form examples', () => {
	// hooks

	beforeEach(() => {
		render(<NativeFormExample />);
	});

	afterEach(cleanup);

	// tests

	test('sends the values of its controls with a native form', async () => {
		const form = within(screen.getByRole('region', { name: 'In a form' }));

		expect(form.getByRole('status')).toHaveTextContent('Not sent yet');

		await userEvent.type(
			form.getByRole('textbox', { name: 'Name' }),
			'Anna',
		);
		await userEvent.type(
			form.getByRole('textbox', { name: 'Budget' }),
			'1250.5',
		);
		await userEvent.click(
			form.getByRole('checkbox', { name: 'I accept the terms' }),
		);
		await userEvent.click(form.getByRole('button', { name: 'Send data' }));

		expect(form.getByRole('status')).toHaveTextContent(
			'Sent: name=Anna · budget=1250.5 · accept=yes',
		);
	});
});
