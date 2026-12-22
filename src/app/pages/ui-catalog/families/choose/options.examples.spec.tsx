import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	CheckboxExample,
	OneLineSelectExample,
	RadioGroupExample,
	RatingExample,
	SliderExample,
	SliderRangeExample,
	SwitchExample,
} from './options.examples.tsx';

describe('options examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<OneLineSelectExample />
				<SliderExample />
				<RatingExample />
				<CheckboxExample />
				<RadioGroupExample />
				<SwitchExample />
				<SliderRangeExample />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('chooses a role from its card', async () => {
		await userEvent.click(screen.getByText('Administrator'));

		expect(
			screen.getByRole('radio', { name: 'Administrator' }),
		).toBeChecked();
	});

	test('keeps the two ends of a range apart', () => {
		const range = screen.getByRole('group', { name: 'Age range' });
		const from = within(range).getByRole('slider', { name: 'From' });

		expect(from).toHaveValue('18');
		expect(within(range).getByRole('slider', { name: 'To' })).toHaveValue(
			'65',
		);

		fireEvent.change(from, { target: { value: '80' } });

		expect(from).toHaveValue('60');
		expect(from).toHaveAttribute('aria-valuetext', '60 years');
	});
});
