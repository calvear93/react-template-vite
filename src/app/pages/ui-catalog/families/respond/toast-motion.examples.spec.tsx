import { UiProvider } from '#libs/ui-core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { ToastMotionExample } from './toast-motion.examples.tsx';

describe('toast motion example', () => {
	// hooks

	beforeEach(() => {
		render(
			<UiProvider>
				<ToastMotionExample />
			</UiProvider>,
		);
	});

	afterEach(cleanup);

	// tests

	test('shows a toast with the motion chosen, its travel only when it applies', async () => {
		const animation = screen.getByRole('combobox', { name: 'Animation' });
		const from = screen.getByRole('combobox', {
			name: 'Where it comes from (travel)',
		});
		const travel = screen.getByRole('slider', { name: 'Travel, in px' });

		expect(travel).toBeDisabled();

		await userEvent.selectOptions(from, 'px');

		expect(travel).toBeEnabled();

		await userEvent.selectOptions(animation, 'pop');

		expect(from).toBeDisabled();
		expect(travel).toBeDisabled();

		await userEvent.click(
			screen.getByRole('button', { name: 'Show the toast' }),
		);

		expect(
			screen
				.getAllByRole('status')
				.find((item) => item.textContent.includes('(1)')),
		).toHaveAttribute('data-entering', 'pop');
	});

	test('moves the toasts of the page with the offset chosen', () => {
		fireEvent.change(
			screen.getByRole('slider', {
				name: 'From the top or bottom (offset.y)',
			}),
			{ target: { value: '72' } },
		);

		expect(
			screen
				.getAllByRole('region')
				.some(
					(region) =>
						region.style.getPropertyValue('--ui-toaster-y') ===
						'72px',
				),
		).toBe(true);
	});
});
