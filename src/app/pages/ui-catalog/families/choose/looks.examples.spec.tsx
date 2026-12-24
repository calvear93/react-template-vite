import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test } from 'vitest';
import { ColorPickerExample, IconPickerExample } from './looks.examples.tsx';

describe('looks examples', () => {
	// hooks

	afterEach(cleanup);

	// tests

	test('takes a color at hand', async () => {
		render(<ColorPickerExample />);
		await userEvent.click(screen.getByRole('button', { name: '#c0392b' }));

		expect(screen.getByText('Color chosen: #c0392b')).toBeInTheDocument();
	});

	test('takes an icon searched in Spanish', async () => {
		render(<IconPickerExample />);
		await userEvent.type(screen.getByRole('searchbox'), 'odontologia');
		await userEvent.click(screen.getByRole('button', { name: 'Tooth' }));

		expect(screen.getByText('Icon chosen: tooth')).toBeInTheDocument();
	});
});
