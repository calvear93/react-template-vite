import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
	ButtonGroupExample,
	ButtonSizesExample,
	ButtonStatesExample,
	ButtonVariantsExample,
	CopyButtonExample,
	IconButtonExample,
	PermissionGateExample,
} from './buttons.examples.tsx';

describe('buttons examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<ButtonVariantsExample />
				<ButtonSizesExample />
				<IconButtonExample />
				<CopyButtonExample />
				<ButtonStatesExample />
				<ButtonGroupExample />
				<PermissionGateExample />
			</>,
		);
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests

	test('shows a button busy while its action runs, then free again', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });

		const button = screen.getByRole('button', {
			name: 'Record attempt',
		});

		await userEvent.click(button);

		expect(button).toHaveAttribute('aria-busy', 'true');

		await act(() => vi.advanceTimersByTimeAsync(1500));

		expect(button).not.toHaveAttribute('aria-busy');
	});

	test('shows the action only to who has the permission', async () => {
		const example = within(
			screen.getByRole('region', { name: 'PermissionGate' }),
		);

		expect(
			example.queryByRole('button', { name: 'Approve report' }),
		).not.toBeInTheDocument();

		await userEvent.click(
			example.getByRole('radio', { name: 'Supervisor' }),
		);

		expect(
			example.getByRole('button', { name: 'Approve report' }),
		).toBeInTheDocument();
	});

	test('names the actions drawn as their icon', () => {
		const example = within(
			screen.getByRole('region', { name: 'IconButton' }),
		);

		expect(
			example.getAllByRole('button').map((button) => button.textContent),
		).toStrictEqual(['Edit record', 'View record', 'Delete record']);
	});

	test('names its group of buttons', () => {
		expect(screen.getByRole('group', { name: 'View' })).toBeInTheDocument();
	});
});
