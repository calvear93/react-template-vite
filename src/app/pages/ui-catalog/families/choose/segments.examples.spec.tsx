import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ViewExample } from './segments.examples.tsx';

describe('segments examples', () => {
	// hooks

	beforeEach(() => {
		render(<ViewExample />);
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests

	test('changes the view from the segmented control', async () => {
		const example = within(
			screen.getByRole('region', { name: 'SegmentedControl' }),
		);

		expect(example.getByText('Shown as a table')).toBeInTheDocument();
		expect(example.getByRole('radio', { name: 'Quarter' })).toBeChecked();

		await userEvent.click(example.getByRole('radio', { name: 'Cards' }));

		expect(example.getByText('Shown as cards')).toBeInTheDocument();
	});
});
