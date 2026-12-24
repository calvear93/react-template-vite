import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { hintOf } from '../../__mocks__/hint.mock.ts';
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

const ADMIN = 'Administrator (every module)';

const ROLES = [
	{
		badge: { text: 'ADM', tone: 'info' as const },
		label: ADMIN,
		value: 'ADM',
	},
	{
		badge: { text: 'RO', tone: 'success' as const },
		label: 'Read only',
		value: 'RO',
	},
	{ label: 'Other', value: 'OTHER' },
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

		expect(hintOf(select)).toBe(
			'A long option that does not fit in the row',
		);
		expect(select).not.toHaveAttribute('title');

		await userEvent.selectOptions(select, 'DIS');

		expect(select).toHaveValue('DIS');
		expect(hintOf(select)).toBe('Discharge');
	});

	test('has no tooltip while the option chosen fits', () => {
		render(
			<Select
				aria-label='Priority'
				defaultValue='NORM'
				options={PRIORITIES}
				truncate
			/>,
		);

		const box = vi
			.spyOn(HTMLElement.prototype, 'clientWidth', 'get')
			.mockReturnValue(80);
		const text = vi
			.spyOn(HTMLElement.prototype, 'scrollWidth', 'get')
			.mockReturnValue(80);
		const select = screen.getByRole('combobox', { name: 'Priority' });

		expect(hintOf(select)).toBe('');

		text.mockReturnValue(120);

		expect(hintOf(select)).toBe(
			'A long option that does not fit in the row',
		);

		box.mockRestore();
		text.mockRestore();
	});

	test('puts the class of the caller on what it returns, cut or not', () => {
		for (const props of [
			{},
			{ truncate: true },
			{ compact: true },
			{ title: 'Own', truncate: true },
		]) {
			const { container } = render(
				<Select
					aria-label='A'
					className='extra'
					options={REGIONS}
					{...props}
				/>,
			);

			const { innerHTML } = container;

			// on the outermost element, and nowhere else
			expect(innerHTML).toMatch(/^<\w+ class="[^"]*\bextra\b/u);
			expect(innerHTML.match(/\bextra\b/gu)).toHaveLength(1);
		}
	});

	test('wraps as before without truncate, and keeps a title of its own with it', () => {
		render(
			<>
				<Select aria-label='A' options={REGIONS} />
				<Select aria-label='B' options={REGIONS} title='Own' truncate />
			</>,
		);

		const plain = screen.getByRole('combobox', { name: 'A' });
		const titled = screen.getByRole('combobox', { name: 'B' });

		expect(within(plain).queryByRole('button')).not.toBeInTheDocument();
		expect(plain).not.toHaveAttribute('title');
		expect(hintOf(plain)).toBe('');
		// its own title is its only hint
		expect(titled).toHaveAttribute('title', 'Own');
		expect(hintOf(titled)).toBe('');
	});

	test('heads an option with its badge, named by its label alone', () => {
		const onError = vi.spyOn(console, 'error');

		render(<Select aria-label='Role' defaultValue='ADM' options={ROLES} />);

		const select = screen.getByRole('combobox', { name: 'Role' });

		// a browser that draws its own select shows the text: badge · label
		expect(
			within(select)
				.getAllByRole('option')
				.map((option) => option.textContent),
		).toStrictEqual([`ADM · ${ADMIN}`, 'RO · Read only', 'Other']);
		// readers hear the label: the badge is hidden from them
		expect(
			within(
				screen.getByRole('option', {
					name: ADMIN,
				}),
			).getByText('ADM'),
		).toHaveAttribute('aria-hidden', 'true');
		expect(select).toHaveValue('ADM');
		expect(onError).not.toHaveBeenCalled();

		onError.mockRestore();
	});

	test('keeps the label of an option with a badge for its tooltip, and the plain option as before', () => {
		render(<Select aria-label='Role' options={ROLES} />);

		expect(
			screen.getByRole('option', {
				name: ADMIN,
			}),
		).toHaveAttribute('data-label', ADMIN);

		const other = screen.getByRole('option', { name: 'Other' });

		expect(other).not.toHaveAttribute('data-label');
		expect(other.innerHTML).toBe('Other');
	});

	test('takes a placeholder with a badge', () => {
		render(
			<Select
				aria-label='Role'
				options={ROLES}
				placeholder={{
					badge: { text: 'NO' },
					label: 'No role (sees everything)',
				}}
			/>,
		);

		const select = screen.getByRole('combobox', { name: 'Role' });
		const empty = screen.getByRole('option', {
			name: 'No role (sees everything)',
		});

		expect(empty).toHaveValue('');
		expect(empty).toHaveTextContent('NO · No role (sees everything)');
		expect(select).toHaveValue('');
	});

	test('shows only the badge closed when compact, the label as its tooltip', async () => {
		render(
			<Select
				aria-label='Role'
				compact
				defaultValue='ADM'
				options={ROLES}
			/>,
		);

		const select = screen.getByRole('combobox', { name: 'Role' });

		// compact is one line: the option chosen in an element of its own
		expect(select).toContainHTML('<selectedcontent></selectedcontent>');

		expect(hintOf(select)).toBe(ADMIN);

		await userEvent.selectOptions(select, 'OTHER');

		expect(hintOf(select)).toBe('Other');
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
