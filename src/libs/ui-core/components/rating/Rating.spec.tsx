import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { Rating } from './Rating.tsx';

inChile();

const LEGEND = 'Atención recibida';
const FOUR = '4 de 5';
/** The value the stars show: the chosen one, or the one under the pointer. */
const SHOWN = 'data-value';

const group = () => screen.getByRole('radiogroup', { name: LEGEND });
const star = (name: string) => screen.getByRole('radio', { name });

describe(Rating, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a group of radios named by its legend, one per star', () => {
		render(<Rating legend={LEGEND} />);

		expect(group()).toBeInTheDocument();
		expect(
			screen
				.getAllByRole('radio')
				.map((radio) => radio.getAttribute('aria-label')),
		).toStrictEqual(['1 de 5', '2 de 5', '3 de 5', FOUR, '5 de 5']);
		expect(screen.getAllByRole('radio')).toHaveLength(5);
	});

	test('takes a value, says it, and fills its stars up to it', async () => {
		const onValueChange = vi.fn();

		render(<Rating legend={LEGEND} onValueChange={onValueChange} />);

		await userEvent.click(star(FOUR));

		expect(star(FOUR)).toBeChecked();
		expect(onValueChange).toHaveBeenCalledWith(4);
		expect(group()).toHaveAttribute(SHOWN, '4');
		expect(screen.getByText(FOUR, { selector: 'output' })).toBeVisible();
	});

	test('moves by the arrows of the keyboard, as radios do', async () => {
		render(<Rating defaultValue={2} legend={LEGEND} />);

		star('2 de 5').focus();
		await userEvent.keyboard('{ArrowRight}');

		expect(star('3 de 5')).toBeChecked();
	});

	test('names each value with the words given', async () => {
		render(
			<Rating
				legend={LEGEND}
				max={3}
				valueLabels={['Mala', 'Regular', 'Buena']}
			/>,
		);

		await userEvent.click(star('Buena'));

		expect(screen.getAllByRole('radio')).toHaveLength(3);
		expect(screen.getByText('Buena', { selector: 'output' })).toBeVisible();
	});

	test('previews the value under the pointer, and lets it go', async () => {
		render(<Rating defaultValue={1} legend={LEGEND} />);

		await userEvent.hover(star('3 de 5'));
		expect(group()).toHaveAttribute(SHOWN, '3');

		await userEvent.unhover(star('3 de 5'));
		expect(group()).toHaveAttribute(SHOWN, '1');
	});

	test('shows a value chosen by the keys even with the pointer still on a star', async () => {
		render(
			<Rating
				legend={LEGEND}
				max={3}
				valueLabels={['Mala', 'Regular', 'Buena']}
			/>,
		);

		await userEvent.hover(star('Mala'));
		await userEvent.click(star('Mala'));
		await userEvent.keyboard('{ArrowRight}');

		expect(star('Regular')).toBeChecked();
		expect(group()).toHaveAttribute(SHOWN, '2');
		expect(
			screen.getByText('Regular', { selector: 'output' }),
		).toBeVisible();
	});

	test('previews nothing while disabled', async () => {
		render(<Rating defaultValue={1} disabled legend={LEGEND} />);

		await userEvent.hover(star(FOUR));

		expect(group()).toHaveAttribute(SHOWN, '1');
	});

	test('starts again when its form is reset', async () => {
		render(
			<form aria-label='Encuesta'>
				<Rating defaultValue={2} legend={LEGEND} name='score' />
				<button type='reset'>Limpiar</button>
			</form>,
		);

		await userEvent.click(star('5 de 5'));
		await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(star('2 de 5')).toBeChecked();
	});

	test('follows the value it is given', () => {
		const { rerender } = render(<Rating legend={LEGEND} value={2} />);

		expect(star('2 de 5')).toBeChecked();

		rerender(<Rating legend={LEGEND} value={5} />);

		expect(star('5 de 5')).toBeChecked();
	});

	test('sends its value with its form under its name, and asks for one when required', () => {
		render(
			<form aria-label='Encuesta'>
				<Rating legend={LEGEND} name='score' required />
			</form>,
		);

		const form = screen.getByRole<HTMLFormElement>('form');

		expect(form.checkValidity()).toBe(false);
		expect(screen.getByText('*')).toBeInTheDocument();

		fireEvent.click(star('5 de 5'));

		expect(new FormData(form).get('score')).toBe('5');
		expect(form.checkValidity()).toBe(true);
	});

	test('takes nothing while disabled', async () => {
		const onValueChange = vi.fn();

		render(
			<Rating disabled legend={LEGEND} onValueChange={onValueChange} />,
		);

		await userEvent.click(star('3 de 5'));

		expect(onValueChange).not.toHaveBeenCalled();
		expect(star('3 de 5')).toBeDisabled();
	});

	test('shows a value only, said in words, when read only', () => {
		render(<Rating legend={LEGEND} readOnly value={4.3} />);

		expect(screen.queryByRole('radio')).not.toBeInTheDocument();
		expect(
			screen.getByRole('img', { name: '4,3 de 5' }),
		).toBeInTheDocument();
	});

	test('says no value when read only and empty', () => {
		render(<Rating legend={LEGEND} readOnly />);

		expect(
			screen.getByRole('img', { name: 'Sin calificación' }),
		).toBeInTheDocument();
	});

	test('takes other texts and keeps the class given', () => {
		render(
			<Rating
				className='extra'
				labels={{ value: (value, max) => `${value}/${max}` }}
				legend={LEGEND}
				max={2}
			/>,
		);

		expect(group()).toHaveClass('extra');
		expect(star('2/2')).toBeInTheDocument();
	});

	test('takes its name, hint, error and required from its Field', () => {
		render(
			<Field
				error='Califique la atención'
				hint='De 1 a 5'
				label='Atención'
				required
			>
				<Rating />
			</Field>,
		);

		const rating = screen.getByRole('radiogroup', { name: 'Atención' });

		expect(rating).toHaveAccessibleDescription(
			'De 1 a 5 Califique la atención',
		);
		expect(rating).toHaveAttribute('aria-invalid', 'true');
		expect(rating).toBeRequired();
		expect(star('1 de 5')).toBeRequired();
	});

	test('ties its own hint and error to the group, the error announced', () => {
		render(
			<Rating
				error='Califique la atención'
				hint='De 1 a 5'
				legend={LEGEND}
			/>,
		);

		expect(group()).toHaveAccessibleDescription(
			'De 1 a 5 Califique la atención',
		);
		expect(group()).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByText('Califique la atención')).toHaveAttribute(
			'aria-live',
			'polite',
		);
	});

	test('a press on the star chosen takes the value away, and says so', async () => {
		const onValueChange = vi.fn();

		render(
			<Rating
				defaultValue={3}
				legend={LEGEND}
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.click(star('3 de 5'));

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
		expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(
			0,
		);
		expect(group()).not.toHaveAttribute(SHOWN);
	});

	test('keeps its value under a press on the star chosen when required', async () => {
		const onValueChange = vi.fn();

		render(
			<Rating
				defaultValue={3}
				legend={LEGEND}
				onValueChange={onValueChange}
				required
			/>,
		);

		await userEvent.click(star('3 de 5'));

		expect(onValueChange).not.toHaveBeenCalled();
		expect(star('3 de 5')).toBeChecked();
	});

	test('tells of no value when a reset takes it away', async () => {
		const onValueChange = vi.fn();

		render(
			<form aria-label='Encuesta'>
				<Rating legend={LEGEND} onValueChange={onValueChange} />
				<button type='reset'>Limpiar</button>
			</form>,
		);

		await userEvent.click(star(FOUR));
		await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(onValueChange).toHaveBeenLastCalledWith(null);
		expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(
			0,
		);
	});

	test('takes a size', () => {
		render(<Rating legend={LEGEND} size='sm' />);

		expect(group()).toHaveAttribute('data-size', 'sm');
	});
});
