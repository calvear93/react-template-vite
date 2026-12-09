import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Field } from '../field/Field.tsx';
import { RadioGroup } from './RadioGroup.tsx';

const KINDS = [
	{ description: 'Atención inmediata', label: 'Urgencia', value: 'urgent' },
	{ label: 'Agendada', value: 'scheduled' },
	{ disabled: true, label: 'Domicilio', value: 'home' },
] as const;

describe(RadioGroup, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a group named by its legend, each radio by its label', () => {
		render(
			<RadioGroup
				className='extra'
				legend='Tipo de atención'
				name='kind'
				options={KINDS}
			/>,
		);

		const group = screen.getByRole('radiogroup', {
			name: 'Tipo de atención',
		});
		const radios = within(group).getAllByRole('radio');

		expect(
			radios.map((radio) => radio.getAttribute('value')),
		).toStrictEqual(['urgent', 'scheduled', 'home']);
		expect(
			within(group).getByRole('radio', { name: 'Urgencia' }),
		).toHaveAccessibleDescription('Atención inmediata');
		expect(radios[2]).toBeDisabled();
		expect(
			radios.every((radio) => radio.getAttribute('name') === 'kind'),
		).toBe(true);
		expect(group).toHaveClass('extra');
	});

	test('works uncontrolled from a default, with the arrow keys', async () => {
		const onValueChange = vi.fn();

		render(
			<RadioGroup
				defaultValue='urgent'
				legend='Tipo'
				onValueChange={onValueChange}
				options={KINDS}
				orientation='horizontal'
			/>,
		);

		expect(screen.getByRole('radio', { name: 'Urgencia' })).toBeChecked();

		await userEvent.tab();
		await userEvent.keyboard('{ArrowDown}');

		expect(screen.getByRole('radio', { name: 'Agendada' })).toBeChecked();
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('scheduled');
	});

	test('shows the value it is given when controlled', async () => {
		const onValueChange = vi.fn();

		render(
			<RadioGroup
				legend='Tipo'
				onValueChange={onValueChange}
				options={KINDS}
				value='scheduled'
				variant='cards'
			/>,
		);

		await userEvent.click(screen.getByText('Urgencia'));

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('urgent');
		expect(screen.getByRole('radio', { name: 'Agendada' })).toBeChecked();
	});

	test('ties its hint and its error to the group and marks it required', () => {
		render(
			<RadioGroup
				error='Elija un tipo de atención'
				hint='Puede cambiarlo después'
				legend='Tipo'
				options={KINDS}
				required
			/>,
		);

		const group = screen.getByRole('radiogroup', { name: 'Tipo' });

		expect(group).toHaveAccessibleDescription(
			'Puede cambiarlo después Elija un tipo de atención',
		);
		expect(screen.getByRole('radio', { name: 'Urgencia' })).toBeRequired();
		expect(group).toHaveAttribute('aria-invalid', 'true');
		expect(group).toBeRequired();
		expect(screen.getByText('Elija un tipo de atención')).toHaveAttribute(
			'aria-live',
			'polite',
		);
	});

	test('disables every option with the group', () => {
		render(<RadioGroup disabled legend='Tipo' options={KINDS} />);

		for (const radio of screen.getAllByRole('radio'))
			expect(radio).toBeDisabled();
	});

	test('takes its name, hint, error and required from its Field', () => {
		render(
			<Field
				error='Elija un tipo de atención'
				hint='Puede cambiarlo después'
				label='Tipo de atención'
				required
			>
				<RadioGroup options={KINDS} />
			</Field>,
		);

		const group = screen.getByRole('radiogroup', {
			name: 'Tipo de atención',
		});

		expect(group).toHaveAccessibleDescription(
			'Puede cambiarlo después Elija un tipo de atención',
		);
		expect(group).toHaveAttribute('aria-invalid', 'true');
		expect(group).toBeRequired();
		expect(screen.getByRole('radio', { name: 'Urgencia' })).toBeRequired();
	});

	test('a press on the label of its Field chooses nothing', async () => {
		render(
			<Field label='Tipo de atención'>
				<RadioGroup options={KINDS} />
			</Field>,
		);

		await userEvent.click(screen.getByText('Tipo de atención'));

		expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(
			0,
		);
	});

	test('is neither invalid nor required until told', () => {
		render(<RadioGroup legend='Tipo' options={KINDS} />);

		const group = screen.getByRole('radiogroup', { name: 'Tipo' });

		expect(group).not.toHaveAttribute('aria-invalid');
		expect(group).not.toBeRequired();
		expect(group).not.toHaveAttribute('aria-describedby');
	});

	test('goes back to its first choice when its form is reset, and tells a controlled one', async () => {
		const onValueChange = vi.fn();

		render(
			<form aria-label='Atención'>
				<RadioGroup
					defaultValue='urgent'
					legend='Tipo'
					name='kind'
					onValueChange={onValueChange}
					options={KINDS}
				/>
				<button type='reset'>Limpiar</button>
			</form>,
		);
		const form = screen.getByRole<HTMLFormElement>('form');

		await userEvent.click(screen.getByRole('radio', { name: 'Agendada' }));

		expect(new FormData(form).get('kind')).toBe('scheduled');

		await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(screen.getByRole('radio', { name: 'Urgencia' })).toBeChecked();
		expect(new FormData(form).get('kind')).toBe('urgent');
		expect(onValueChange).toHaveBeenLastCalledWith('urgent');
	});

	test('goes back to no choice on a reset when it started with none', async () => {
		render(
			<form aria-label='Atención'>
				<RadioGroup legend='Tipo' name='kind' options={KINDS} />
				<button type='reset'>Limpiar</button>
			</form>,
		);

		await userEvent.click(screen.getByRole('radio', { name: 'Agendada' }));
		await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(
			0,
		);
	});

	test('takes a size', () => {
		render(<RadioGroup legend='Tipo' options={KINDS} size='lg' />);

		expect(screen.getByRole('radiogroup')).toHaveAttribute(
			'data-size',
			'lg',
		);
	});
});
