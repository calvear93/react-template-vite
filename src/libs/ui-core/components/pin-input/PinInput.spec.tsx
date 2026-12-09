import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { PinInput } from './PinInput.tsx';

inChile();

const box = (index: number, total = 6) =>
	screen.getByRole<HTMLInputElement>('textbox', {
		name: `Dígito ${index} de ${total}`,
	});
const values = () =>
	screen
		.getAllByRole<HTMLInputElement>('textbox')
		.map((input) => input.value)
		.join('');

describe(PinInput, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a group named by its field, one box per digit', () => {
		render(
			<Field
				hint='Lo enviamos a su correo'
				label='Código de verificación'
			>
				<PinInput />
			</Field>,
		);

		const group = screen.getByRole('group', {
			name: 'Código de verificación',
		});

		expect(group).toBeInTheDocument();
		expect(screen.getAllByRole('textbox')).toHaveLength(6);
		expect(box(1)).toHaveAccessibleDescription('Lo enviamos a su correo');
	});

	test('lets the browser fill its first box with a code it read, digits only', () => {
		render(<PinInput aria-label='Código' />);

		expect(box(1)).toHaveAttribute('autocomplete', 'one-time-code');
		expect(box(2)).toHaveAttribute('autocomplete', 'off');
		expect(box(1)).toHaveAttribute('inputmode', 'numeric');
	});

	test('moves to the next box as it is typed, and tells when it is complete', async () => {
		const onValueChange = vi.fn();
		const onComplete = vi.fn();

		render(
			<PinInput
				aria-label='Código'
				length={4}
				onComplete={onComplete}
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.click(box(1, 4));
		await userEvent.keyboard('1234');

		expect(values()).toBe('1234');
		expect(onValueChange).toHaveBeenLastCalledWith('1234');
		expect(onComplete).toHaveBeenCalledExactlyOnceWith('1234');
		expect(box(4, 4)).toHaveFocus();
	});

	test('refuses what is not a digit', async () => {
		render(<PinInput aria-label='Código' length={4} />);

		await userEvent.click(box(1, 4));
		await userEvent.keyboard('a1-2');

		expect(values()).toBe('12');
		expect(box(3, 4)).toHaveFocus();
	});

	test('takes letters too when alphanumeric', async () => {
		render(<PinInput aria-label='Código' length={4} type='alphanumeric' />);

		const first = screen.getByRole('textbox', { name: 'Carácter 1 de 4' });

		await userEvent.click(first);
		await userEvent.keyboard('a1B-2');

		expect(values()).toBe('A1B2');
		expect(first).toHaveAttribute('inputmode', 'text');
	});

	test('fills every box from a paste, from the first', async () => {
		const onComplete = vi.fn();

		render(<PinInput aria-label='Código' onComplete={onComplete} />);

		await userEvent.click(box(3));
		await userEvent.paste('12 34 56 78');

		expect(values()).toBe('123456');
		expect(onComplete).toHaveBeenCalledWith('123456');
		expect(box(6)).toHaveFocus();
	});

	test('takes a code the browser fills in its first box (one-time-code)', () => {
		render(<PinInput aria-label='Código' length={4} />);

		fireEvent.change(box(1, 4), { target: { value: '4321' } });

		expect(values()).toBe('4321');
	});

	test('sends a box that is past the first empty one to it', async () => {
		render(<PinInput aria-label='Código' />);

		await userEvent.click(box(5));

		expect(box(1)).toHaveFocus();
	});

	test('goes back with Backspace, and takes the digit away', async () => {
		render(<PinInput aria-label='Código' defaultValue='123' />);

		await userEvent.click(box(4));
		await userEvent.keyboard('{Backspace}');

		expect(values()).toBe('12');
		expect(box(3)).toHaveFocus();

		await userEvent.keyboard('{Backspace}');

		expect(values()).toBe('1');
	});

	test('takes a digit out of the middle, the next ones moving back', async () => {
		render(<PinInput aria-label='Código' defaultValue='1234' />);

		await userEvent.click(box(2));
		await userEvent.keyboard('{Delete}');

		expect(values()).toBe('134');
	});

	test('replaces the digit of a box it is typed over', async () => {
		render(<PinInput aria-label='Código' defaultValue='1234' />);

		await userEvent.click(box(2));
		await userEvent.keyboard('9');

		expect(values()).toBe('1934');
		expect(box(3)).toHaveFocus();
	});

	test('moves between its boxes with the arrows, Home and End', async () => {
		render(<PinInput aria-label='Código' defaultValue='123' />);

		await userEvent.click(box(2));
		await userEvent.keyboard('{ArrowRight}');
		expect(box(3)).toHaveFocus();

		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
		expect(box(1)).toHaveFocus();

		await userEvent.keyboard('{End}');
		expect(box(4)).toHaveFocus();

		await userEvent.keyboard('{Home}');
		expect(box(1)).toHaveFocus();
	});

	test('hides what is typed when masked', () => {
		render(<PinInput aria-label='Código' defaultValue='12' mask />);

		const first = screen.getByLabelText<HTMLInputElement>('Dígito 1 de 6');

		expect(first).toHaveAttribute('type', 'password');
		expect(first.value).toBe('1');
	});

	test('sends the code with its form under its name, and asks for it whole', () => {
		render(
			<form aria-label='Ingreso'>
				<PinInput
					aria-label='Código'
					defaultValue='12'
					name='otp'
					required
				/>
			</form>,
		);

		const form = screen.getByRole<HTMLFormElement>('form');

		expect(new FormData(form).get('otp')).toBe('12');
		expect(form.checkValidity()).toBe(false);

		fireEvent.invalid(box(1));

		expect(
			screen.getByText('Escriba los 6 caracteres del código'),
		).toBeVisible();
		expect(box(1)).toHaveAttribute('aria-invalid', 'true');
	});

	test('says a code is missing when required and empty, and once left half done', async () => {
		render(
			<>
				<PinInput aria-label='Código' required />
				<button type='button'>Siguiente</button>
			</>,
		);

		fireEvent.invalid(box(1));
		expect(screen.getByText('Escriba el código')).toBeVisible();

		await userEvent.click(box(1));
		await userEvent.keyboard('12');
		await userEvent.click(
			screen.getByRole('button', { name: 'Siguiente' }),
		);

		expect(
			screen.getByText('Escriba los 6 caracteres del código'),
		).toBeVisible();
	});

	test('follows the value it is given', () => {
		const { rerender } = render(
			<PinInput aria-label='Código' value='12' />,
		);

		expect(values()).toBe('12');

		rerender(<PinInput aria-label='Código' value='987654' />);

		expect(values()).toBe('987654');
	});

	test('starts again when its form is reset', async () => {
		render(
			<form aria-label='Ingreso'>
				<PinInput aria-label='Código' defaultValue='1' name='otp' />
				<button type='reset'>Limpiar</button>
			</form>,
		);

		await userEvent.click(box(2));
		await userEvent.keyboard('2');
		await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(values()).toBe('1');
	});

	test('takes nothing while disabled', () => {
		render(<PinInput aria-label='Código' disabled />);

		expect(box(1)).toBeDisabled();
		expect(box(6)).toBeDisabled();
	});

	test('takes other texts and keeps the class given', () => {
		render(
			<PinInput
				aria-label='Código'
				className='extra'
				labels={{
					digit: (index, total) => `Casilla ${index}/${total}`,
				}}
				length={2}
			/>,
		);

		expect(screen.getByRole('group', { name: 'Código' })).toHaveClass(
			'extra',
		);
		expect(
			screen.getByRole('textbox', { name: 'Casilla 2/2' }),
		).toBeInTheDocument();
	});

	test('is invalid and required as its Field says, its error with each box', () => {
		render(
			<Field error='El código no coincide' label='Código' required>
				<PinInput size='sm' />
			</Field>,
		);

		expect(screen.getByRole('group', { name: 'Código' })).toHaveAttribute(
			'data-size',
			'sm',
		);
		expect(box(1)).toBeInvalid();
		expect(box(1)).toHaveAccessibleDescription('El código no coincide');
	});

	test('keeps the name given in words inside a Field', () => {
		render(
			<Field label='Código'>
				<PinInput aria-label='Código de la app' />
			</Field>,
		);

		expect(
			screen.getByRole('group', { name: 'Código de la app' }),
		).toBeInTheDocument();
	});
});
