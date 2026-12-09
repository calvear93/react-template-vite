import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { TimeGrid } from './TimeGrid.tsx';

const LEGEND = 'Horas disponibles';
const slot = (name: RegExp | string) => screen.getByRole('radio', { name });
const names = () =>
	screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'));

const Controlled = () => {
	const [time, setTime] = useState('08:20');

	return (
		<>
			<TimeGrid
				end='09:00'
				interval={20}
				legend={LEGEND}
				onValueChange={setTime}
				start='08:00'
				value={time}
			/>
			<output>{time}</output>
			<button onClick={() => setTime('08:40')} type='button'>
				otra
			</button>
		</>
	);
};

inChile();

describe(TimeGrid, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a group named by its legend, one radio per time of its agenda', () => {
		render(
			<TimeGrid
				className='extra'
				end='13:00'
				interval={20}
				legend={LEGEND}
				start='08:00'
			/>,
		);

		const group = screen.getByRole('radiogroup', { name: LEGEND });

		expect(group).toHaveClass('extra');
		expect(names()).toHaveLength(15);
		expect(names().at(0)).toBe('08:00');
		expect(names().at(-1)).toBe('12:40');
		expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(
			0,
		);
	});

	test('takes the times it is given instead', () => {
		render(<TimeGrid legend={LEGEND} slots={['09:00', '11:30']} />);

		expect(names()).toStrictEqual(['09:00', '11:30']);
	});

	test('says a taken time is taken, and does not let it be chosen', async () => {
		const onValueChange = vi.fn();

		render(
			<TimeGrid
				end='09:00'
				interval={20}
				legend={LEGEND}
				onValueChange={onValueChange}
				start='08:00'
				unavailable={['08:20']}
			/>,
		);

		expect(slot('08:20, ocupada')).toBeDisabled();

		await userEvent.click(slot('08:20, ocupada'));

		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('chooses a time with a press, and the arrows move the choice past a taken one', async () => {
		const onValueChange = vi.fn();

		render(
			<TimeGrid
				end='09:00'
				interval={20}
				legend={LEGEND}
				onValueChange={onValueChange}
				start='08:00'
				unavailable={['08:20']}
			/>,
		);

		await userEvent.click(slot('08:00'));
		expect(slot('08:00')).toBeChecked();
		expect(onValueChange).toHaveBeenLastCalledWith('08:00');

		await userEvent.keyboard('{ArrowRight}');

		expect(slot('08:40')).toBeChecked();
		expect(slot('08:40')).toHaveFocus();
		expect(onValueChange).toHaveBeenLastCalledWith('08:40');
	});

	test('follows a controlled value', async () => {
		render(<Controlled />);

		expect(slot('08:20')).toBeChecked();

		await userEvent.click(screen.getByRole('button', { name: 'otra' }));

		expect(slot('08:40')).toBeChecked();
	});

	test('sends the time chosen with its form, asks for one when required, and goes back on a reset', async () => {
		render(
			<form aria-label='Agenda'>
				<TimeGrid
					defaultValue='08:20'
					end='09:00'
					interval={20}
					legend={LEGEND}
					name='time'
					required
					start='08:00'
				/>
				<button type='reset'>Deshacer</button>
			</form>,
		);
		const form = screen.getByRole<HTMLFormElement>('form');

		expect(new FormData(form).get('time')).toBe('08:20');
		expect(slot('08:00')).toBeRequired();

		await userEvent.click(slot('08:40'));
		expect(new FormData(form).get('time')).toBe('08:40');

		await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }));

		expect(slot('08:20')).toBeChecked();
	});

	test('ties its hint and its error to the group', () => {
		render(
			<TimeGrid
				end='09:00'
				error='Elija una hora'
				hint='Atención de 20 minutos'
				legend={LEGEND}
				start='08:00'
			/>,
		);

		const group = screen.getByRole('radiogroup', { name: LEGEND });

		expect(group).toHaveAccessibleDescription(
			'Atención de 20 minutos Elija una hora',
		);
		expect(group).toHaveAttribute('aria-invalid', 'true');
	});

	test('says so when there is no time to choose', () => {
		render(
			<TimeGrid
				end='08:00'
				labels={{ empty: 'Sin horas este día' }}
				legend={LEGEND}
				start='08:00'
			/>,
		);

		expect(screen.queryByRole('radio')).not.toBeInTheDocument();
		expect(screen.getByText('Sin horas este día')).toBeInTheDocument();
	});

	test('can be disabled whole', () => {
		render(<TimeGrid disabled legend={LEGEND} slots={['09:00']} />);

		expect(slot('09:00')).toBeDisabled();
	});

	test('takes its name, hint, error and required from its Field', () => {
		render(
			<Field
				error='Elija una hora'
				hint='Atención de 20 minutos'
				label='Hora de la atención'
				required
			>
				<TimeGrid end='09:00' start='08:00' />
			</Field>,
		);

		const group = screen.getByRole('radiogroup', {
			name: 'Hora de la atención',
		});

		expect(group).toHaveAccessibleDescription(
			'Atención de 20 minutos Elija una hora',
		);
		expect(group).toHaveAttribute('aria-invalid', 'true');
		expect(group).toBeRequired();
		expect(slot('08:00')).toBeRequired();
	});

	test('says it is required, and announces its error', () => {
		render(
			<TimeGrid
				end='09:00'
				error='Elija una hora'
				legend={LEGEND}
				required
				start='08:00'
			/>,
		);

		expect(screen.getByRole('radiogroup', { name: LEGEND })).toBeRequired();
		expect(screen.getByText('Elija una hora')).toHaveAttribute(
			'aria-live',
			'polite',
		);
	});
});
