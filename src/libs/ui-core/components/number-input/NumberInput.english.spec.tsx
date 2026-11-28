import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test } from 'vitest';
import { Field } from '../field/Field.tsx';
import { NumberInput } from './NumberInput.tsx';

const input = () =>
	screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Weight' });

describe('NumberInput in English', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('writes its decimals with the dot of the language, a comma typed included', async () => {
		render(
			<Field label='Weight'>
				<NumberInput decimals={1} unit='kg' />
			</Field>,
		);

		await userEvent.type(input(), '72,5');

		expect(input()).toHaveValue('72.5');
		expect(input()).toHaveAttribute('aria-valuetext', '72.5 kg');
	});

	test('says its limits and names its buttons in the language', async () => {
		render(
			<Field label='Weight'>
				<NumberInput max={300} stepper unit='kg' />
			</Field>,
		);

		await userEvent.type(input(), '400');
		await userEvent.tab();

		expect(input()).toHaveAccessibleDescription('The maximum is 300 kg');
		expect(screen.getByRole('button', { name: 'Increase' })).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Decrease' })).toBeEnabled();
	});
});
