import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { YearPicker } from './YearPicker.tsx';

const field = () => screen.getByRole<HTMLInputElement>('textbox');
const opener = () =>
	screen.getByRole('button', { name: 'Abrir lista de años' });
const dialog = () => screen.queryByRole('dialog', { name: 'Elegir año' });
const button = (name: string) => screen.getByRole('button', { name });

inChile();

describe(YearPicker, () => {
	// hooks
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-11-05T15:00:00Z'));
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('is a text field that says its format, with its list closed', () => {
		const ref = createRef<HTMLInputElement>();

		render(<YearPicker aria-label='Año' className='extra' ref={ref} />);

		expect(ref.current).toBe(field());
		expect(field()).toHaveAttribute('placeholder', 'aaaa');
		expect(field()).toHaveAccessibleDescription(
			'Formato: año de cuatro cifras, por ejemplo 2026',
		);
		expect(dialog()).not.toBeInTheDocument();
	});

	test('tells the year once its four digits are typed, and takes no fifth', async () => {
		const onValueChange = vi.fn();

		render(<YearPicker aria-label='Año' onValueChange={onValueChange} />);

		await userEvent.type(field(), '20265');

		expect(field()).toHaveValue('2026');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026');
	});

	test('says a text that is no year once the field is left', async () => {
		render(<YearPicker aria-label='Año' />);

		await userEvent.type(field(), '20a');
		await userEvent.click(document.body);

		expect(
			screen.getByText(
				'Año no válido: use cuatro cifras, por ejemplo 2026',
			),
		).toBeInTheDocument();
		expect(field()).toHaveAttribute('aria-invalid', 'true');
	});

	test.each([
		{
			message: 'El año no puede ser anterior a 2000',
			props: { min: '2000' },
			typed: '1999',
		},
		{
			message: 'El año no puede ser posterior a 2026',
			props: { max: '2026' },
			typed: '2027',
		},
	])('says $message', async ({ message, props, typed }) => {
		render(<YearPicker aria-label='Año' {...props} />);

		await userEvent.type(field(), typed);
		await userEvent.click(document.body);

		expect(screen.getByText(message)).toBeInTheDocument();
	});

	test('asks for a required year once it was edited, within its Field', async () => {
		render(
			<Field label='Año de la licencia' required>
				<YearPicker />
			</Field>,
		);

		await userEvent.type(field(), '2');
		await userEvent.type(field(), '{Backspace}');
		await userEvent.click(document.body);

		expect(
			screen.getByText('Escriba el año o elíjalo en la lista'),
		).toBeInTheDocument();
		expect(field()).toHaveAccessibleName(/Año de la licencia/u);
	});

	test('sends the year with its form', async () => {
		render(
			<form aria-label='Licencia'>
				<YearPicker aria-label='Año' name='year' />
			</form>,
		);

		await userEvent.type(field(), '2024');

		expect(screen.getByRole('form')).toHaveFormValues({ year: '2024' });
	});

	test('opens its years on this one, and takes the one picked', async () => {
		const onValueChange = vi.fn();

		render(<YearPicker aria-label='Año' onValueChange={onValueChange} />);

		await userEvent.click(opener());

		expect(dialog()).toBeInTheDocument();
		expect(button('2026')).toHaveFocus();

		await userEvent.click(button('2021'));

		expect(field()).toHaveValue('2021');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2021');
		expect(dialog()).not.toBeInTheDocument();
	});

	test('picks this year and clears from its foot, this year only within its limits', async () => {
		const { rerender } = render(<YearPicker aria-label='Año' />);

		await userEvent.click(opener());
		await userEvent.click(button('Este año'));

		expect(field()).toHaveValue('2026');

		await userEvent.click(opener());
		await userEvent.click(button('Limpiar'));

		expect(field()).toHaveValue('');

		rerender(<YearPicker aria-label='Año' max='2020' />);
		await userEvent.click(opener());

		expect(button('Este año')).toBeDisabled();
	});

	test('takes the messages and texts given', async () => {
		render(
			<YearPicker
				aria-label='Año'
				labels={{ open: 'Ver años' }}
				messages={{ invalid: 'Ese año no existe' }}
			/>,
		);

		await userEvent.type(field(), '1');
		await userEvent.click(document.body);

		expect(screen.getByText('Ese año no existe')).toBeInTheDocument();
		expect(button('Ver años')).toBeInTheDocument();
	});
});
