import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ActionsSection } from './actions.section.tsx';

describe(ActionsSection, () => {
	// hooks
	beforeEach(() => {
		render(<ActionsSection />);
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test.each([
		'Button: variants',
		'Button: sizes and icons',
		'CopyButton',
		'Button: states and links',
		'ButtonGroup and block',
		'Badge',
		'Chip',
		'Avatar and StatusDot',
		'Indicator',
		'SegmentedControl',
		'Waiting: Spinner, Skeleton and Progress',
		'Spinner: variants',
		'Loading',
		'RingProgress',
		'PermissionGate',
	])('has the example “%s”', (title) => {
		expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
	});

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

	test('removes a chip with its button and restores them all', async () => {
		const chips = within(screen.getByRole('region', { name: 'Chip' }));

		await userEvent.click(
			chips.getByRole('button', { name: 'Remove John Carter' }),
		);

		expect(chips.queryByText('John Carter')).not.toBeInTheDocument();

		await userEvent.click(
			chips.getByRole('button', { name: 'Remove Reset' }),
		);

		expect(chips.getByText('John Carter')).toBeInTheDocument();
	});

	test('names its progress bars and its group of buttons', () => {
		expect(
			screen.getByRole('progressbar', { name: 'Documents uploaded' }),
		).toHaveValue(3);
		expect(screen.getByRole('group', { name: 'View' })).toBeInTheDocument();
	});

	test('changes the view from the segmented control', async () => {
		const example = within(
			screen.getByRole('region', { name: 'SegmentedControl' }),
		);

		expect(example.getByText('Shown as a table')).toBeInTheDocument();
		expect(example.getByRole('radio', { name: 'Quarter' })).toBeChecked();

		await userEvent.click(example.getByRole('radio', { name: 'Cards' }));

		expect(example.getByText('Shown as cards')).toBeInTheDocument();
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
});
