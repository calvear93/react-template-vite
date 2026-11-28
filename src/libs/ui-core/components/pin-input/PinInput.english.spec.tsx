import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { Field } from '../field/Field.tsx';
import { PinInput } from './PinInput.tsx';

describe('PinInput in English', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('names its boxes and asks for the code in the language', () => {
		render(
			<form aria-label='Verify'>
				<Field label='Code'>
					<PinInput
						length={4}
						name='otp'
						required
						type='alphanumeric'
					/>
				</Field>
			</form>,
		);

		expect(screen.getByRole('group', { name: 'Code' })).toBeInTheDocument();

		const first = screen.getByRole('textbox', { name: 'Character 1 of 4' });

		fireEvent.input(first, { target: { value: '7' } });
		fireEvent.invalid(first);

		expect(
			screen.getByText('Type the 4 characters of the code'),
		).toBeVisible();
	});
});
