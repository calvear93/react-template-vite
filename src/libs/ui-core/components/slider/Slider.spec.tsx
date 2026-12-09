import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { Slider } from './Slider.tsx';

inChile();

const slider = (name = 'Dolor') =>
	screen.getByRole<HTMLInputElement>('slider', { name });

const PAIN = [
	{ label: 'Sin dolor', value: 0 },
	{ value: 5 },
	{ label: 'Máximo', value: 10 },
];

describe(Slider, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a native slider that starts at its minimum, its ref on the input', () => {
		const ref = createRef<HTMLInputElement>();

		render(
			<Slider aria-label='Dolor' className='extra' max={10} ref={ref} />,
		);

		expect(slider()).toHaveValue('0');
		expect(slider()).toHaveAttribute('min', '0');
		expect(slider()).toHaveAttribute('max', '10');
		expect(slider()).toHaveAttribute('step', '1');
		expect(ref.current).toBe(slider());
	});

	test('moves and tells its value', () => {
		const onValueChange = vi.fn();

		render(
			<Slider
				aria-label='Dolor'
				defaultValue={3}
				max={10}
				onValueChange={onValueChange}
			/>,
		);

		fireEvent.change(slider(), { target: { value: '7' } });

		expect(slider()).toHaveValue('7');
		expect(onValueChange).toHaveBeenLastCalledWith(7);
	});

	test('follows the value given from outside', () => {
		const onValueChange = vi.fn();
		const { rerender } = render(
			<Slider
				aria-label='Dolor'
				max={10}
				onValueChange={onValueChange}
				value={2}
			/>,
		);

		fireEvent.change(slider(), { target: { value: '9' } });

		expect(onValueChange).toHaveBeenLastCalledWith(9);
		expect(slider()).toHaveValue('2');

		rerender(<Slider aria-label='Dolor' max={10} value={9} />);

		expect(slider()).toHaveValue('9');
	});

	test('says its value in words and shows it when asked', () => {
		render(
			<Slider
				aria-label='Dolor'
				defaultValue={4}
				formatValue={(value) => `${value} de 10`}
				max={10}
				showValue
			/>,
		);

		expect(slider()).toHaveAttribute('aria-valuetext', '4 de 10');
		expect(screen.getByText('4 de 10')).toHaveAttribute(
			'aria-hidden',
			'true',
		);
	});

	test('writes its value as a number of the locale by default', () => {
		render(
			<Slider
				aria-label='Dosis'
				defaultValue={2.5}
				max={5}
				showValue
				step={0.5}
			/>,
		);

		expect(slider('Dosis')).toHaveAttribute('aria-valuetext', '2,5');
		expect(screen.getByText('2,5')).toBeInTheDocument();
	});

	test('names its marks under the track, hidden from assistive technology', () => {
		render(<Slider aria-label='Dolor' marks={PAIN} max={10} />);

		expect(screen.getByText('Sin dolor')).toHaveAttribute(
			'aria-hidden',
			'true',
		);
		expect(screen.getByText('Sin dolor')).toHaveAttribute(
			'data-edge',
			'start',
		);
		expect(screen.getByText('5')).toHaveAttribute('data-edge', 'middle');
		expect(screen.getByText('Máximo')).toHaveAttribute('data-edge', 'end');
	});

	test('keeps a scale without length at its start', () => {
		render(
			<Slider
				aria-label='Dolor'
				marks={[{ value: 3 }]}
				max={3}
				min={3}
			/>,
		);

		expect(screen.getByText('3')).toHaveAttribute('data-edge', 'start');
	});

	test('sends its value under its name, and goes back to its first one when its form is reset', () => {
		render(
			<form aria-label='Evaluación'>
				<Slider
					aria-label='Dolor'
					defaultValue={2}
					max={10}
					name='pain'
				/>
			</form>,
		);
		const form = screen.getByRole<HTMLFormElement>('form', {
			name: 'Evaluación',
		});

		fireEvent.change(slider(), { target: { value: '8' } });

		expect(new FormData(form).get('pain')).toBe('8');

		fireEvent.reset(form);

		expect(slider()).toHaveValue('2');
	});

	test('can be disabled', async () => {
		render(<Slider aria-label='Dolor' disabled max={10} />);

		expect(slider()).toBeDisabled();

		await userEvent.click(slider());

		expect(slider()).toHaveValue('0');
	});

	test('takes its label and hint from its Field', () => {
		render(
			<Field hint='0 es sin dolor' label='Dolor'>
				<Slider max={10} />
			</Field>,
		);

		expect(slider()).toHaveAccessibleDescription('0 es sin dolor');
	});

	test('takes a size, one thumb or two', () => {
		render(
			<>
				<Slider aria-label='Dolor' size='sm' />
				<Slider aria-label='Edad' range size='lg' />
			</>,
		);

		expect(slider()).toBeInTheDocument();
		expect(screen.getByRole('group', { name: 'Edad' })).toHaveAttribute(
			'data-size',
			'lg',
		);
	});

	describe('range', () => {
		const from = () =>
			screen.getByRole<HTMLInputElement>('slider', { name: 'Desde' });
		const to = () =>
			screen.getByRole<HTMLInputElement>('slider', { name: 'Hasta' });
		const move = (thumb: HTMLInputElement, value: number) =>
			fireEvent.change(thumb, { target: { value: String(value) } });

		test('is a group of two native sliders, named «Desde» and «Hasta», over the whole scale', () => {
			render(
				<Slider aria-label='Edad' className='extra' max={90} range />,
			);

			const group = screen.getByRole('group', { name: 'Edad' });

			expect(group).toHaveClass('extra');
			expect(from()).toHaveValue('0');
			expect(to()).toHaveValue('90');
			expect(from()).toHaveAttribute('max', '90');
			expect(to()).toHaveAttribute('min', '0');
		});

		test('tells its track where each end is', () => {
			render(<Slider aria-label='Edad' defaultValue={[25, 75]} range />);

			const group = screen.getByRole('group', { name: 'Edad' });

			expect(group.style.getPropertyValue('--ui-slider-start')).toBe(
				'0.25',
			);
			expect(group.style.getPropertyValue('--ui-slider-end')).toBe(
				'0.75',
			);
		});

		test('moves each end, tells both, and says each in words', () => {
			const onValueChange = vi.fn();

			render(
				<Slider
					aria-label='Edad'
					defaultValue={[18, 65]}
					formatValue={(value) => `${value} años`}
					max={100}
					onValueChange={onValueChange}
					range
					showValue
				/>,
			);

			move(from(), 30);

			expect(onValueChange).toHaveBeenLastCalledWith([30, 65]);

			move(to(), 50);

			expect(onValueChange).toHaveBeenLastCalledWith([30, 50]);
			expect(from()).toHaveAttribute('aria-valuetext', '30 años');
			expect(to()).toHaveAttribute('aria-valuetext', '50 años');
			expect(screen.getByText('30 años – 50 años')).toHaveAttribute(
				'aria-hidden',
				'true',
			);
		});

		test('never lets its ends cross, nor come closer than the distance asked', () => {
			const onValueChange = vi.fn();

			render(
				<Slider
					aria-label='Edad'
					defaultValue={[20, 40]}
					minDistance={5}
					onValueChange={onValueChange}
					range
				/>,
			);

			move(from(), 60);

			expect(from()).toHaveValue('35');
			expect(onValueChange).toHaveBeenLastCalledWith([35, 40]);

			move(to(), 10);

			expect(to()).toHaveValue('40');
			expect(onValueChange).toHaveBeenCalledTimes(1);
		});

		test('lets its ends meet by default', () => {
			render(<Slider aria-label='Edad' defaultValue={[20, 40]} range />);

			move(to(), 5);

			expect(to()).toHaveValue('20');
		});

		test('follows the value given from outside, put in order', () => {
			const { rerender } = render(
				<Slider aria-label='Edad' range value={[10, 20]} />,
			);

			move(from(), 15);

			expect(from()).toHaveValue('10');

			rerender(<Slider aria-label='Edad' range value={[70, 30]} />);

			expect(from()).toHaveValue('30');
			expect(to()).toHaveValue('70');
		});

		test('sends its ends under their names, and goes back to its first ones on a reset', () => {
			const onValueChange = vi.fn();

			render(
				<form aria-label='Filtros'>
					<Slider
						aria-label='Edad'
						defaultValue={[18, 65]}
						endName='ageTo'
						onValueChange={onValueChange}
						range
						startName='ageFrom'
					/>
				</form>,
			);
			const form = screen.getByRole<HTMLFormElement>('form');

			move(from(), 25);
			move(to(), 40);

			expect(new FormData(form).get('ageFrom')).toBe('25');
			expect(new FormData(form).get('ageTo')).toBe('40');

			fireEvent.reset(form);

			expect(from()).toHaveValue('18');
			expect(to()).toHaveValue('65');
			expect(onValueChange).toHaveBeenLastCalledWith([18, 65]);
		});

		test('takes its name, hint, error and the id of its label from its Field', () => {
			render(
				<Field
					error='Elija un rango de al menos 5 años'
					hint='En años cumplidos'
					label='Rango de edad'
				>
					<Slider range />
				</Field>,
			);

			expect(
				screen.getByRole('group', { name: 'Rango de edad' }),
			).toBeInTheDocument();
			expect(from()).toHaveAccessibleDescription(
				'En años cumplidos Elija un rango de al menos 5 años',
			);
			expect(to()).toBeInvalid();
			expect(screen.getByText('Rango de edad')).toHaveAttribute(
				'for',
				from().id,
			);
		});

		test('takes other names for its ends, its marks, and is disabled whole', () => {
			render(
				<Slider
					aria-label='Precio'
					disabled
					labels={{ end: undefined, start: 'Mínimo' }}
					marks={[{ value: 0 }, { label: 'Tope', value: 100 }]}
					range
				/>,
			);

			expect(
				screen.getByRole('slider', { name: 'Mínimo' }),
			).toBeDisabled();
			expect(to()).toBeDisabled();
			expect(screen.getByText('Tope')).toHaveAttribute(
				'data-edge',
				'end',
			);
		});
	});
});
