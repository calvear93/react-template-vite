import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Field } from '../field/Field.tsx';
import { Select } from './Select.tsx';

const REGIONS = [
	{ label: 'Metropolitana', value: 'RM' },
	{ label: 'Valparaíso', value: 'V' },
	{ disabled: true, label: 'Biobío', value: 'VIII' },
];

const PRIORITIES = [
	{ label: 'A long option that does not fit in the row', value: 'NORM' },
	{ label: 'Discharge', value: 'DIS' },
];

describe(Select, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a native select with its options and an empty choice first', () => {
		const ref = createRef<HTMLSelectElement>();

		render(
			<Select
				aria-label='Región'
				className='extra'
				options={REGIONS}
				placeholder='Seleccione…'
				ref={ref}
			/>,
		);

		const select = screen.getByRole('combobox', { name: 'Región' });
		const options = within(select).getAllByRole('option');

		expect(options.map((option) => option.textContent)).toStrictEqual([
			'Seleccione…',
			'Metropolitana',
			'Valparaíso',
			'Biobío',
		]);
		expect(select).toHaveValue('');
		expect(options[3]).toBeDisabled();
		expect(ref.current).toBe(select);
	});

	test('groups its options under headings that are not options', async () => {
		const onChange = vi.fn();

		render(
			<Select
				aria-label='Comuna'
				onChange={onChange}
				options={[
					{
						label: 'Metropolitana',
						options: [
							{ label: 'Ñuñoa', value: 'nunoa' },
							{ label: 'Maipú', value: 'maipu' },
						],
					},
					{
						disabled: true,
						label: 'Valparaíso',
						options: [{ label: 'Viña del Mar', value: 'vina' }],
					},
					{ label: 'Otra', value: 'other' },
				]}
				placeholder='Seleccione…'
			/>,
		);

		const select = screen.getByRole('combobox', { name: 'Comuna' });
		const groups = within(select).getAllByRole('group');

		expect(
			groups.map((group) => group.getAttribute('label')),
		).toStrictEqual(['Metropolitana', 'Valparaíso']);
		expect(groups[1]).toBeDisabled();
		// the headings are not choices: the empty one, three in groups and one loose
		expect(within(select).getAllByRole('option')).toHaveLength(5);

		await userEvent.selectOptions(select, 'maipu');

		expect(select).toHaveValue('maipu');
		expect(onChange).toHaveBeenCalledOnce();
	});

	test('works uncontrolled and tells what was chosen', async () => {
		const onChange = vi.fn();

		render(
			<Select
				aria-label='Región'
				defaultValue='V'
				name='region'
				onChange={onChange}
				options={REGIONS}
			/>,
		);

		const select = screen.getByRole('combobox', { name: 'Región' });

		expect(select).toHaveValue('V');

		await userEvent.selectOptions(select, 'Metropolitana');

		expect(select).toHaveValue('RM');
		expect(onChange).toHaveBeenCalledOnce();
	});

	test('holds the option chosen in an element of its own when it stays on one line', () => {
		const onError = vi.spyOn(console, 'error');

		const { rerender } = render(
			<Select aria-label='Priority' options={PRIORITIES} truncate />,
		);

		const select = screen.getByRole('combobox', { name: 'Priority' });
		// the button is not a choice: the browser shows the option chosen in it
		const holder = within(select).getByRole('button');

		expect(select).toContainHTML('<selectedcontent></selectedcontent>');
		expect(within(select).getAllByRole('option')).toHaveLength(2);

		// other options: the same element stays, and React has nothing to say about it
		rerender(
			<Select
				aria-label='Priority'
				options={[{ label: 'X', value: 'X' }]}
				truncate
			/>,
		);

		expect(within(select).getByRole('button')).toBe(holder);
		expect(within(select).getAllByRole('option')).toHaveLength(1);
		expect(onError).not.toHaveBeenCalled();

		onError.mockRestore();
	});

	test('tells the option chosen in its tooltip when it stays on one line', async () => {
		render(
			<Select
				aria-label='Priority'
				defaultValue='NORM'
				options={PRIORITIES}
				truncate
			/>,
		);

		const select = screen.getByRole('combobox', { name: 'Priority' });

		await userEvent.hover(select);

		expect(select).toHaveAttribute(
			'title',
			'A long option that does not fit in the row',
		);

		await userEvent.selectOptions(select, 'DIS');
		await userEvent.unhover(select);
		await userEvent.hover(select);

		expect(select).toHaveValue('DIS');
		expect(select).toHaveAttribute('title', 'Discharge');
	});

	test('wraps as before without truncate, and keeps a title of its own with it', async () => {
		render(
			<>
				<Select aria-label='A' options={REGIONS} />
				<Select aria-label='B' options={REGIONS} title='Own' truncate />
			</>,
		);

		const plain = screen.getByRole('combobox', { name: 'A' });
		const titled = screen.getByRole('combobox', { name: 'B' });

		await userEvent.hover(plain);
		await userEvent.hover(titled);

		expect(within(plain).queryByRole('button')).not.toBeInTheDocument();
		expect(plain).not.toHaveAttribute('title');
		expect(titled).toHaveAttribute('title', 'Own');
	});

	test.each(['sm', 'md', 'lg'] as const)(
		'takes options as children and its name from the field (%s)',
		(size) => {
			render(
				<Field error='Elija una región' label='Región' required>
					<Select size={size}>
						<option value='RM'>Metropolitana</option>
					</Select>
				</Field>,
			);

			const select = screen.getByRole('combobox', { name: 'Región' });

			expect(select).toBeRequired();
			expect(select).toBeInvalid();
			expect(within(select).getByRole('option')).toHaveValue('RM');
		},
	);
});
