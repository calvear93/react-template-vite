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
});
