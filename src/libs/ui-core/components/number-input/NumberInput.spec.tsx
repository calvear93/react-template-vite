import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { NumberInput, type NumberInputProps } from './NumberInput.tsx';

inChile();

const FORM = 'Signos';
const LABEL = 'Peso';
const INVALID = 'aria-invalid';

const renderNumber = (props: Partial<NumberInputProps> = {}) => {
	const onValueChange = vi.fn();

	render(
		<NumberInput
			aria-label={LABEL}
			onValueChange={onValueChange}
			{...props}
		/>,
	);

	return onValueChange;
};

/** A NumberInput in a form, as the form sends it. */
const renderInForm = (props: Partial<NumberInputProps> = {}) => {
	const onValueChange = vi.fn();

	const view = render(
		<form aria-label={FORM}>
			<NumberInput
				aria-label={LABEL}
				onValueChange={onValueChange}
				{...props}
			/>
		</form>,
	);

	return { onValueChange, ...view };
};

const input = () =>
	screen.getByRole<HTMLInputElement>('spinbutton', { name: LABEL });

const form = () => screen.getByRole<HTMLFormElement>('form', { name: FORM });

describe(NumberInput, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a spin button, empty at first, its ref on the input', () => {
		const ref = createRef<HTMLInputElement>();

		renderNumber({ className: 'extra', ref });

		expect(input()).toHaveValue('');
		expect(input()).toHaveAttribute('inputmode', 'numeric');
		expect(input()).not.toHaveAttribute('aria-valuenow');
		expect(input()).toBeValid();
		expect(ref.current).toBe(input());
	});

	test('takes a comma or a dot as its decimal separator, and tells the number', async () => {
		const onValueChange = renderNumber({ decimals: 1 });

		expect(input()).toHaveAttribute('inputmode', 'decimal');

		await userEvent.type(input(), '72.55');

		expect(input()).toHaveValue('72,5');
		expect(onValueChange).toHaveBeenLastCalledWith(72.5);

		await userEvent.clear(input());

		expect(onValueChange).toHaveBeenLastCalledWith(null);
	});

	test('takes a minus only when its limits allow a negative number', async () => {
		renderNumber({ min: -10 });

		await userEvent.type(input(), '-4');

		expect(input()).toHaveValue('-4');
	});

	test('says its value with its unit, the unit shown but not read twice', () => {
		renderNumber({
			decimals: 1,
			defaultValue: 36.5,
			max: 42,
			min: 34,
			unit: '°C',
			unitLabel: 'grados',
		});

		// a spin button's value is its aria-valuenow, a number
		expect(Number(input().getAttribute('aria-valuenow'))).toBe(36.5);
		expect(input()).toHaveAttribute('aria-valuetext', '36,5 grados');
		expect(input()).toHaveAttribute('aria-valuemin', '34');
		expect(input()).toHaveAttribute('aria-valuemax', '42');
		expect(screen.getByText('°C')).toHaveAttribute('aria-hidden', 'true');
	});

	test('reads the unit itself when it has no spoken name', () => {
		renderNumber({ defaultValue: 120, unit: 'mmHg' });

		expect(input()).toHaveAttribute('aria-valuetext', '120 mmHg');
	});

	test('moves by its step with the arrows and by ten steps with the page keys', async () => {
		const onValueChange = renderNumber({
			decimals: 1,
			max: 50,
			min: 0,
			step: 0.5,
		});

		await userEvent.click(input());
		await userEvent.keyboard('{ArrowUp}');

		expect(input()).toHaveValue('0');

		await userEvent.keyboard('{ArrowUp}{ArrowUp}{PageUp}');

		expect(input()).toHaveValue('6');

		await userEvent.keyboard('{ArrowDown}{PageDown}');

		expect(input()).toHaveValue('0,5');
		expect(onValueChange).toHaveBeenLastCalledWith(0.5);
	});

	test('goes to its limits with Home and End, and never past them', async () => {
		renderNumber({ max: 50, min: 0 });

		await userEvent.click(input());
		await userEvent.keyboard('{End}');

		expect(input()).toHaveValue('50');

		await userEvent.keyboard('{PageUp}');

		expect(input()).toHaveValue('50');

		await userEvent.keyboard('{Home}');

		expect(input()).toHaveValue('0');
	});

	test('leaves Home and End to the text without limits, and other keys to whoever listens', async () => {
		const onKeyDown = vi.fn();

		renderNumber({ defaultValue: 12, onKeyDown });

		await userEvent.click(input());
		await userEvent.keyboard('{Home}{End}a');

		expect(input()).toHaveValue('12');
		expect(onKeyDown).toHaveBeenCalledTimes(3);
	});

	test('does not move a read-only field', async () => {
		renderNumber({ defaultValue: 5, readOnly: true });

		await userEvent.click(input());
		await userEvent.keyboard('{ArrowUp}');

		expect(input()).toHaveValue('5');
	});

	test('says when its number is over its maximum once it is left, and stops its form', async () => {
		renderNumber({ max: 300, min: 1, unit: 'kg' });

		await userEvent.type(input(), '450');

		expect(input()).toBeInvalid();
		expect(input()).not.toHaveAttribute(INVALID);

		await userEvent.tab();

		expect(input()).toHaveAttribute(INVALID, 'true');
		expect(input()).toHaveAccessibleDescription('El máximo es 300 kg');
	});

	test('says when its number is under its minimum, and stops saying it once it is right', async () => {
		renderNumber({ min: 1 });

		await userEvent.type(input(), '0');
		await userEvent.tab();

		expect(input()).toHaveAccessibleDescription('El mínimo es 1');

		await userEvent.type(input(), '5');

		expect(input()).toBeValid();
		expect(input()).not.toHaveAttribute(INVALID);
	});

	test('asks for a number, as usted, when its text is not one', async () => {
		renderNumber({ min: -5 });

		await userEvent.type(input(), '-');
		await userEvent.tab();

		expect(input()).toHaveAccessibleDescription('Escriba un número');
	});

	test('says a sign alone is not a number, and takes the texts given', async () => {
		renderNumber({
			messages: { invalid: 'Falta el número' },
			min: -5,
		});

		await userEvent.type(input(), '-');
		await userEvent.tab();

		expect(input()).toHaveAccessibleDescription('Falta el número');
	});

	test('tidies its text once it is left', async () => {
		renderNumber({ decimals: 2 });

		await userEvent.type(input(), '007,50');
		await userEvent.tab();

		expect(input()).toHaveValue('7,5');
	});

	test('has buttons to step, out of the tab order, disabled at its limits', async () => {
		const onValueChange = renderNumber({
			defaultValue: 1,
			max: 2,
			min: 0,
			stepper: true,
		});
		const less = screen.getByRole('button', { name: 'Disminuir' });
		const more = screen.getByRole('button', { name: 'Aumentar' });

		expect(more).toHaveAttribute('tabindex', '-1');

		await userEvent.click(more);

		expect(input()).toHaveValue('2');
		expect(more).toBeDisabled();
		expect(onValueChange).toHaveBeenLastCalledWith(2);

		await userEvent.click(less);
		await userEvent.click(less);

		expect(less).toBeDisabled();
	});

	test('takes the names of its buttons, all disabled with the field', () => {
		renderNumber({
			disabled: true,
			labels: { decrement: 'Menos', increment: 'Más' },
			stepper: true,
		});

		expect(screen.getByRole('button', { name: 'Menos' })).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Más' })).toBeDisabled();
	});

	test('sends the clean number to its form under its name, none when disabled', async () => {
		const { rerender } = renderInForm({ decimals: 1, name: 'weight' });

		await userEvent.type(input(), '72,5');

		expect(new FormData(form()).get('weight')).toBe('72.5');

		rerender(
			<form aria-label={FORM}>
				<NumberInput
					aria-label={LABEL}
					decimals={1}
					disabled
					name='weight'
				/>
			</form>,
		);

		expect(new FormData(form()).get('weight')).toBeNull();
	});

	test('follows a value given from outside', () => {
		const { rerender } = render(
			<NumberInput aria-label={LABEL} decimals={1} value={70} />,
		);

		expect(input()).toHaveValue('70');

		rerender(<NumberInput aria-label={LABEL} decimals={1} value={null} />);

		expect(input()).toHaveValue('');
	});

	test('keeps what is typed when the value from outside is the same number', async () => {
		render(<NumberInput aria-label={LABEL} decimals={1} value={7} />);

		await userEvent.type(input(), ',');

		expect(input()).toHaveValue('7,');
	});

	test('goes back to its first number when its form is reset', async () => {
		const { onValueChange } = renderInForm({ defaultValue: 70, max: 100 });

		await userEvent.clear(input());
		await userEvent.type(input(), '200');
		await userEvent.tab();
		fireEvent.reset(form());

		expect(input()).toHaveValue('70');
		expect(input()).not.toHaveAttribute(INVALID);
		expect(onValueChange).toHaveBeenLastCalledWith(70);
	});

	test('a reset that finds it as it was tells nothing', () => {
		const { onValueChange } = renderInForm();

		fireEvent.reset(form());

		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('takes its label, hint and error from its Field', () => {
		render(
			<Field error='Revise el peso' hint='En kilos' label={LABEL}>
				<NumberInput />
			</Field>,
		);

		expect(input()).toHaveAttribute(INVALID, 'true');
		expect(input()).toHaveAccessibleDescription(/En kilos/u);
	});
});
