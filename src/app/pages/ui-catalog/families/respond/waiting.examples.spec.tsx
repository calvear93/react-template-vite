import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
	LoadingExample,
	RingProgressExample,
	SpinnerVariantsExample,
	WaitingExample,
} from './waiting.examples.tsx';

describe('waiting examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<WaitingExample />
				<SpinnerVariantsExample />
				<LoadingExample />
				<RingProgressExample />
			</>,
		);
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests

	test('names the twelve drawings of a spinner, and shows it in a busy button', () => {
		const variants = within(
			screen.getByRole('region', { name: 'Spinner: variants' }),
		);

		expect(variants.getByText('core')).toBeInTheDocument();
		expect(variants.getByText('drops')).toBeInTheDocument();
		expect(variants.getByText('ripple')).toBeInTheDocument();
		expect(
			variants.getByRole('button', { name: 'Save changes' }),
		).toHaveAttribute('aria-busy', 'true');
		expect(variants.getByRole('status')).toHaveTextContent(
			'Searching the catalog',
		);
	});

	test('shows a loader, and one that tells a long wait', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });

		const loaders = within(screen.getByRole('region', { name: 'Loading' }));

		// the wait starts again, now on the clock of the test
		await userEvent.click(
			loaders.getByRole('button', { name: 'Repeat the wait' }),
		);

		expect(loaders.getByText('drops')).toBeInTheDocument();
		expect(loaders.getByText('Loading orders')).toBeInTheDocument();

		await act(() => vi.advanceTimersByTimeAsync(1000));

		expect(
			loaders.getByText('One more moment, still loading'),
		).toBeInTheDocument();
	});

	test('names its progress bars', () => {
		expect(
			screen.getByRole('progressbar', { name: 'Documents uploaded' }),
		).toHaveValue(3);
	});
});
