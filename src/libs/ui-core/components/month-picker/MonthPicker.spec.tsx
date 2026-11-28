import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { setLocale } from '../../format/locale.ts';
import { Field } from '../field/Field.tsx';
import { MonthPicker } from './MonthPicker.tsx';

const field = () => screen.getByRole<HTMLInputElement>('textbox');
const opener = () =>
	screen.getByRole('button', { name: 'Abrir lista de meses' });
const dialog = () => screen.queryByRole('dialog', { name: 'Elegir mes' });
const button = (name: string) => screen.getByRole('button', { name });

const Controlled = () => {
	const [month, setMonth] = useState('2026-01');

	return (
		<>
			<MonthPicker
				aria-label='Mes'
				onValueChange={setMonth}
				value={month}
			/>
			<output>{month}</output>
			<button onClick={() => setMonth('2025-07')} type='button'>
				otro
			</button>
		</>
	);
};

inChile();

describe(MonthPicker, () => {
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

		render(<MonthPicker aria-label='Mes' className='extra' ref={ref} />);

		expect(ref.current).toBe(field());
		expect(field()).toHaveAttribute('placeholder', 'mm-aaaa');
		expect(field()).toHaveAccessibleDescription(
			'Formato: mm-aaaa, por ejemplo 11-2026',
		);
		expect(opener()).toHaveAttribute('aria-expanded', 'false');
		expect(dialog()).not.toBeInTheDocument();
	});

	test('writes and reads a month as the locale does, in its language', async () => {
		setLocale('en-US');

		const onValueChange = vi.fn();

		render(
			<MonthPicker aria-label='Month' onValueChange={onValueChange} />,
		);

		const input = screen.getByRole('textbox', { name: 'Month' });

		expect(input).toHaveAttribute('placeholder', 'mm/yyyy');
		expect(input).toHaveAccessibleDescription(
			'Format: mm/yyyy, for example 11/2026',
		);

		await userEvent.type(input, '032026');

		expect(input).toHaveValue('03/2026');
		expect(onValueChange).toHaveBeenLastCalledWith('2026-03');
	});

	test('puts the dash while the month is typed and tells its ISO value', async () => {
		const onValueChange = vi.fn();

		render(<MonthPicker aria-label='Mes' onValueChange={onValueChange} />);

		await userEvent.type(field(), '112026');

		expect(field()).toHaveValue('11-2026');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-11');
	});

	test.each(['3/2026', '2026-03', ' 03.2026 '])(
		'takes «%s» pasted for the month it is',
		async (pasted) => {
			const onValueChange = vi.fn();

			render(
				<MonthPicker aria-label='Mes' onValueChange={onValueChange} />,
			);

			await userEvent.click(field());
			await userEvent.paste(pasted);

			expect(field()).toHaveValue('03-2026');
			expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-03');
		},
	);

	test('types in what is pasted and is no month written whole', async () => {
		render(<MonthPicker aria-label='Mes' />);

		await userEvent.click(field());
		await userEvent.paste('0320');

		expect(field()).toHaveValue('03-20');
	});

	test('leaves a pasted month to whoever handles the paste', async () => {
		const onPaste = vi.fn((event: { preventDefault: () => void }) =>
			event.preventDefault(),
		);

		render(<MonthPicker aria-label='Mes' onPaste={onPaste} />);

		await userEvent.click(field());
		await userEvent.paste('3/2026');

		expect(onPaste).toHaveBeenCalledOnce();
		expect(field()).toHaveValue('');
	});

	test('takes no pasted month while read-only', () => {
		render(<MonthPicker aria-label='Mes' readOnly />);

		fireEvent.paste(field(), {
			clipboardData: { getData: () => '3/2026' },
		});

		expect(field()).toHaveValue('');
	});

	test('says a wrong month once the field is left, and ties it to the field', async () => {
		render(<MonthPicker aria-label='Mes' />);

		await userEvent.type(field(), '132026');

		expect(field()).not.toHaveAttribute('aria-invalid');

		await userEvent.click(document.body);

		expect(field()).toHaveAttribute('aria-invalid', 'true');
		expect(field()).toHaveAccessibleDescription(
			/Mes no válido: use mm-a{4}, por ejemplo 11-2026/u,
		);
		expect(field()).toBeInvalid();
	});

	test.each([
		{
			message: 'El mes no puede ser anterior a marzo de 2026',
			props: { min: '2026-03' },
			typed: '022026',
		},
		{
			message: 'El mes no puede ser posterior a noviembre de 2026',
			props: { max: '2026-11' },
			typed: '122026',
		},
	])('says $message', async ({ message, props, typed }) => {
		render(<MonthPicker aria-label='Mes' {...props} />);

		await userEvent.type(field(), typed);
		await userEvent.click(document.body);

		expect(screen.getByText(message)).toBeInTheDocument();
	});

	test('asks for a required month once it was edited', async () => {
		render(
			<Field label='Período de cotización' required>
				<MonthPicker />
			</Field>,
		);

		await userEvent.type(field(), '1');
		await userEvent.type(field(), '{Backspace}');
		await userEvent.click(document.body);

		expect(
			screen.getByText('Escriba el mes (mm-aaaa) o elíjalo en la lista'),
		).toBeInTheDocument();
		expect(field()).toBeRequired();
		expect(field()).toHaveAccessibleName(/Período de cotización/u);
	});

	test('says the messages given', async () => {
		render(
			<MonthPicker
				aria-label='Mes'
				messages={{ invalid: 'Ese mes no existe', required: undefined }}
			/>,
		);

		await userEvent.type(field(), '132026');
		await userEvent.click(document.body);

		expect(screen.getByText('Ese mes no existe')).toBeInTheDocument();
	});

	test('sends the ISO month with its form', async () => {
		render(
			<form aria-label='Cotización'>
				<MonthPicker aria-label='Mes' name='period' />
			</form>,
		);

		await userEvent.type(field(), '112026');

		expect(screen.getByRole('form')).toHaveFormValues({
			period: '2026-11',
		});
	});

	test('opens its months from its button, the focus on this month', async () => {
		render(<MonthPicker aria-label='Mes' />);

		await userEvent.click(opener());

		expect(dialog()).toBeInTheDocument();
		expect(button('noviembre de 2026')).toHaveFocus();
	});

	test('takes the month picked, closes and gives the focus back to the field', async () => {
		const onValueChange = vi.fn();

		render(<MonthPicker aria-label='Mes' onValueChange={onValueChange} />);

		await userEvent.click(opener());
		await userEvent.click(button('marzo de 2026'));

		expect(field()).toHaveValue('03-2026');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-03');
		expect(dialog()).not.toBeInTheDocument();
		expect(field()).toHaveFocus();
	});

	test('opens with Alt + ↓ and closes with Escape, the focus back on the field', async () => {
		render(<MonthPicker aria-label='Mes' defaultValue='2024-02' />);

		field().focus();
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

		expect(button('febrero de 2024')).toHaveFocus();

		await userEvent.keyboard('{Escape}');

		expect(dialog()).not.toBeInTheDocument();
		expect(field()).toHaveFocus();
	});

	test('picks this month and clears from its foot', async () => {
		render(<MonthPicker aria-label='Mes' />);

		await userEvent.click(opener());
		await userEvent.click(button('Este mes'));

		expect(field()).toHaveValue('11-2026');

		await userEvent.click(opener());
		await userEvent.click(button('Limpiar'));

		expect(field()).toHaveValue('');
	});

	test.each([{ min: '2026-12' }, { max: '2026-10' }])(
		'cannot pick this month out of its limits ($min$max)',
		async (limits) => {
			render(<MonthPicker aria-label='Mes' {...limits} />);

			await userEvent.click(opener());

			expect(button('Este mes')).toBeDisabled();
		},
	);

	test('shows the value given and takes a new one from outside', async () => {
		render(<Controlled />);

		expect(field()).toHaveValue('01-2026');

		await userEvent.click(button('otro'));

		expect(field()).toHaveValue('07-2025');
	});

	test('tells its parent what is typed over the value given', async () => {
		render(<Controlled />);

		await userEvent.clear(field());
		await userEvent.type(field(), '042026');

		expect(screen.getByRole('status')).toHaveTextContent('2026-04');
	});

	test('cannot be typed in nor opened while disabled', () => {
		render(<MonthPicker aria-label='Mes' disabled />);

		expect(field()).toBeDisabled();
		expect(opener()).toBeDisabled();
	});

	test('takes other texts', () => {
		render(
			<MonthPicker
				aria-label='Mes'
				labels={{ open: 'Ver meses', thisMonth: undefined }}
			/>,
		);

		expect(button('Ver meses')).toBeInTheDocument();
	});
});
