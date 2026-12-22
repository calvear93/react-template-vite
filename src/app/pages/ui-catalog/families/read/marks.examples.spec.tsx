import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
	AvatarExample,
	BadgeExample,
	ChipExample,
	IndicatorExample,
} from './marks.examples.tsx';

describe('marks examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<BadgeExample />
				<ChipExample />
				<AvatarExample />
				<IndicatorExample />
			</>,
		);
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests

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
});
