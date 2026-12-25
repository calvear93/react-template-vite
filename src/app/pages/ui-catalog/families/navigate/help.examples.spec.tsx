import { UiProvider } from '#libs/ui-core';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	ShortcutsDialogExample,
	TutorialsDialogExample,
} from './help.examples.tsx';

const press = (name: string) =>
	userEvent.click(screen.getByRole('button', { name }));

describe('help examples', () => {
	// hooks
	beforeEach(() => {
		render(
			<UiProvider>
				<TutorialsDialogExample />
				<ShortcutsDialogExample />
			</UiProvider>,
		);
	});

	afterEach(cleanup);

	// tests
	test('offers its tutorials, and starts one', async () => {
		await press('Start a tutorial');

		const [first] = await screen.findAllByRole('button', { name: 'Start' });

		await userEvent.click(first);

		await expect(
			screen.findByRole('dialog', { name: 'How it works' }),
		).resolves.toBeInTheDocument();
	});

	test('starts one without the window', async () => {
		await press('Start one directly');

		await expect(
			screen.findByRole('dialog', { name: 'How it works' }),
		).resolves.toBeInTheDocument();
	});

	test('lists the shortcuts', async () => {
		await press('See the shortcuts');

		expect(
			screen.getByRole('dialog', { name: 'Keyboard shortcuts' }),
		).toHaveTextContent('Orders');
	});
});
