import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { Input } from './Input.tsx';

inChile();

const CLEAR = 'Limpiar';
const clearButton = () => screen.queryByRole('button', { name: CLEAR });

describe(Input, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a text input by default that works uncontrolled', async () => {
		const ref = createRef<HTMLInputElement>();

		render(
			<Input
				aria-label='Nombre'
				className='extra'
				defaultValue='Ana'
				name='name'
				ref={ref}
			/>,
		);

		const input = screen.getByRole('textbox', { name: 'Nombre' });

		await userEvent.type(input, ' Pérez');

		expect(input).toHaveAttribute('type', 'text');
		expect(input).toHaveValue('Ana Pérez');
		expect(input).toHaveClass('extra');
		expect(ref.current).toBe(input);
	});

	test('works controlled and keeps the type given', async () => {
		const onChange = vi.fn();

		render(
			<Input
				aria-label='Correo'
				onChange={onChange}
				type='email'
				value='a@example.com'
			/>,
		);

		const input = screen.getByRole('textbox', { name: 'Correo' });

		await userEvent.type(input, 'x');

		expect(input).toHaveAttribute('type', 'email');
		expect(input).toHaveValue('a@example.com');
		expect(onChange).toHaveBeenCalledOnce();
	});

	test.each(['sm', 'md', 'lg'] as const)(
		'renders the size %s, disabled when asked',
		(size) => {
			render(<Input aria-label='Dato' disabled size={size} />);

			expect(
				screen.getByRole('textbox', { name: 'Dato' }),
			).toBeDisabled();
		},
	);

	test('has no button to clear it unless it is clearable', () => {
		render(<Input aria-label='Nombre' defaultValue='Ana' />);

		expect(clearButton()).not.toBeInTheDocument();
	});

	test('clears what was typed in it, uncontrolled: its onChange and its form hear it, the focus goes back', async () => {
		const onChange = vi.fn();
		const onFormInput = vi.fn();
		const ref = createRef<HTMLInputElement>();

		render(
			<form aria-label='Filtros' onInput={onFormInput}>
				<Input
					aria-label='Buscar'
					className='extra'
					clearable
					name='q'
					onChange={onChange}
					ref={ref}
					type='search'
				/>
			</form>,
		);

		const input = screen.getByRole('searchbox', { name: 'Buscar' });

		await userEvent.type(input, 'esguince');
		onChange.mockClear();
		onFormInput.mockClear();
		await userEvent.click(screen.getByRole('button', { name: CLEAR }));

		expect(input).toHaveValue('');
		expect(input).toHaveFocus();
		expect(onChange).toHaveBeenCalledOnce();
		expect(onFormInput).toHaveBeenCalledOnce();
		expect(clearButton()).not.toBeInTheDocument();
	});

	test('keeps its class and its ref on the input when clearable, its button only while it has text', async () => {
		const ref = createRef<HTMLInputElement>();

		render(
			<Input aria-label='Buscar' className='extra' clearable ref={ref} />,
		);

		const input = screen.getByRole('textbox', { name: 'Buscar' });

		expect(clearButton()).not.toBeInTheDocument();
		expect(ref.current).toBe(input);
		expect(input).toHaveClass('extra');

		await userEvent.type(input, 'a');

		expect(clearButton()).toBeInTheDocument();
	});

	test('clears a controlled input through its onChange', async () => {
		const Search = () => {
			const [text, setText] = useState('licencia');

			return (
				<Input
					aria-label='Buscar'
					clearable
					labels={{ clear: 'Borrar búsqueda' }}
					onChange={(event) => setText(event.target.value)}
					value={text}
				/>
			);
		};

		render(<Search />);

		await userEvent.click(
			screen.getByRole('button', { name: 'Borrar búsqueda' }),
		);

		expect(screen.getByRole('textbox', { name: 'Buscar' })).toHaveValue('');
		expect(
			screen.queryByRole('button', { name: 'Borrar búsqueda' }),
		).not.toBeInTheDocument();
	});

	test('keeps the text of a controlled input whose parent does not take the change', async () => {
		const onChange = vi.fn();

		render(
			<Input
				aria-label='Folio'
				clearable
				onChange={onChange}
				value='A-1'
			/>,
		);

		await userEvent.click(screen.getByRole('button', { name: CLEAR }));

		expect(onChange).toHaveBeenCalledOnce();
		expect(screen.getByRole('textbox', { name: 'Folio' })).toHaveValue(
			'A-1',
		);
		expect(clearButton()).toBeInTheDocument();
	});

	test.each([{ disabled: true }, { readOnly: true }])(
		'offers no clearing while it is %o',
		(state) => {
			render(
				<Input
					aria-label='Folio'
					clearable
					defaultValue='A-1'
					{...state}
				/>,
			);

			expect(clearButton()).not.toBeInTheDocument();
		},
	);

	test('shows its button again when a reset form puts its first text back', async () => {
		render(
			<form aria-label='Filtros'>
				<Input aria-label='Buscar' clearable defaultValue='ana' />
				<button type='reset'>Restablecer</button>
			</form>,
		);

		await userEvent.click(screen.getByRole('button', { name: CLEAR }));

		expect(clearButton()).not.toBeInTheDocument();

		await userEvent.click(
			screen.getByRole('button', { name: 'Restablecer' }),
		);

		expect(screen.getByRole('textbox', { name: 'Buscar' })).toHaveValue(
			'ana',
		);
		expect(clearButton()).toBeInTheDocument();
	});

	test('takes its label, error and required from its Field when clearable too', () => {
		render(
			<Field error='Escriba un nombre' label='Nombre' required>
				<Input clearable defaultValue='x' />
			</Field>,
		);

		const input = screen.getByRole('textbox', { name: /Nombre/u });

		expect(input).toBeInvalid();
		expect(input).toBeRequired();
		expect(input).toHaveAccessibleDescription('Escriba un nombre');
	});
});
