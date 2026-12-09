import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { PasswordInput, type PasswordInputProps } from './PasswordInput.tsx';

inChile();

const SHOW = 'Mostrar contraseña';
const HIDE = 'Ocultar contraseña';
const CAPS_LOCK = 'Bloq Mayús activado';
const PRESSED = 'aria-pressed';
const SECRET = 'Secreta#2026';
const TYPE = 'type';
const STATE = 'data-state';

const renderInput = (props: PasswordInputProps = {}) =>
	render(
		<div data-testid='host'>
			<PasswordInput aria-label='Contraseña' {...props} />
		</div>,
	);

const input = () => screen.getByLabelText<HTMLInputElement>('Contraseña');
const toggle = () => screen.getByRole('button', { name: SHOW });

/** A key pressed in the field, with Caps Lock as the keyboard has it. */
const press = (type: 'keyDown' | 'keyUp', isCapsLockOn: boolean) => {
	const event = new KeyboardEvent(type.toLowerCase(), {
		bubbles: true,
		key: 'a',
	});

	vi.spyOn(event, 'getModifierState').mockImplementation(
		(key) => key === 'CapsLock' && isCapsLockOn,
	);
	fireEvent(input(), event);
};

describe(PasswordInput, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a password field that hides what is typed, for the current password by default', async () => {
		const ref = createRef<HTMLInputElement>();

		renderInput({ className: 'extra', name: 'password', ref });

		await userEvent.type(input(), SECRET);

		expect(input()).toHaveAttribute(TYPE, 'password');
		expect(input()).toHaveAttribute('autocomplete', 'current-password');
		expect(input()).toHaveAttribute('name', 'password');
		expect(input()).toHaveValue(SECRET);
		expect(ref.current).toBe(input());
	});

	test('gives its class to the wrapper, not to the field', () => {
		renderInput({ className: 'extra' });

		expect(screen.getByTestId('host')).toContainHTML('extra');
		expect(input()).not.toHaveClass('extra');
	});

	test('takes another autoComplete and works controlled', async () => {
		const onChange = vi.fn();

		renderInput({
			autoComplete: 'new-password',
			onChange,
			value: 'abc',
		});

		await userEvent.type(input(), 'x');

		expect(input()).toHaveAttribute('autocomplete', 'new-password');
		expect(input()).toHaveValue('abc');
		expect(onChange).toHaveBeenCalledOnce();
	});

	test('shows and hides what was typed with its button, which says its state', async () => {
		renderInput({ defaultValue: SECRET });

		expect(toggle()).toHaveAttribute(PRESSED, 'false');
		expect(toggle()).toHaveAttribute('title', SHOW);
		expect(toggle()).toHaveAttribute(STATE, 'hidden');

		await userEvent.click(toggle());

		expect(input()).toHaveAttribute(TYPE, 'text');
		expect(input()).toHaveValue(SECRET);
	});

	test('says it is pressed while the password is shown, and hides it again', async () => {
		renderInput({ defaultValue: SECRET });

		await userEvent.click(toggle());

		expect(toggle()).toHaveAttribute(PRESSED, 'true');
		expect(toggle()).toHaveAttribute('title', HIDE);
		expect(toggle()).toHaveAttribute(STATE, 'visible');

		await userEvent.click(toggle());

		expect(input()).toHaveAttribute(TYPE, 'password');
		expect(toggle()).toHaveAttribute(PRESSED, 'false');
	});

	test('never submits its form with that button', async () => {
		const onSubmit = vi.fn((event: Event) => event.preventDefault());

		render(
			<form onSubmit={onSubmit as never}>
				<PasswordInput aria-label='Contraseña' name='password' />
			</form>,
		);

		await userEvent.click(toggle());

		expect(toggle()).toHaveAttribute(TYPE, 'button');
		expect(onSubmit).not.toHaveBeenCalled();
	});

	test('keeps the focus and the caret of the field when the button is pressed with the pointer', async () => {
		renderInput({ defaultValue: SECRET });

		input().focus();
		input().setSelectionRange(3, 7);

		await userEvent.click(toggle());

		expect(input()).toHaveFocus();
		expect(input().selectionStart).toBe(3);
		expect(input().selectionEnd).toBe(7);
	});

	test('keeps the focus on the button when it is pressed with the keyboard', async () => {
		renderInput({ defaultValue: 'abc' });

		input().focus();
		await userEvent.tab();
		await userEvent.keyboard('{Enter}');

		expect(toggle()).toHaveFocus();
		expect(input()).toHaveAttribute(TYPE, 'text');
	});

	test('keeps its value in the field alone', async () => {
		renderInput({ name: 'password' });

		await userEvent.type(input(), SECRET);
		await userEvent.click(toggle());

		// nothing else holds it: no second input, no text, no attribute
		expect(screen.getAllByDisplayValue(SECRET)).toStrictEqual([input()]);
		expect(screen.getByTestId('host')).not.toHaveTextContent(SECRET);
		expect(screen.getByTestId('host')).not.toContainHTML(SECRET);
	});

	test('says politely that Caps Lock is on while the field has the focus', () => {
		renderInput();

		const notice = screen.getByText('', { selector: '[aria-live]' });

		expect(notice).toHaveAttribute('aria-live', 'polite');
		expect(notice).toBeEmptyDOMElement();

		input().focus();
		press('keyDown', true);

		expect(notice).toHaveTextContent(CAPS_LOCK);

		press('keyUp', false);

		expect(notice).toBeEmptyDOMElement();
	});

	test('forgets Caps Lock when the field is left', () => {
		renderInput();
		press('keyUp', true);

		expect(screen.getByText(CAPS_LOCK)).toBeInTheDocument();

		fireEvent.blur(input());

		expect(screen.queryByText(CAPS_LOCK)).not.toBeInTheDocument();
	});

	test('still calls the handlers it was given', () => {
		const onBlur = vi.fn();
		const onKeyDown = vi.fn();
		const onKeyUp = vi.fn();

		renderInput({ onBlur, onKeyDown, onKeyUp });

		press('keyDown', false);
		press('keyUp', false);
		fireEvent.blur(input());

		expect(onKeyDown).toHaveBeenCalledOnce();
		expect(onKeyUp).toHaveBeenCalledOnce();
		expect(onBlur).toHaveBeenCalledOnce();
	});

	test('takes its label, hint, error and required from its Field, as an Input does', () => {
		render(
			<Field
				error='La contraseña no coincide'
				hint='Mínimo 12 caracteres'
				label='Contraseña'
				required
			>
				<PasswordInput name='password' />
			</Field>,
		);

		const field = screen.getByLabelText(/^Contraseña/u);

		expect(field).toHaveAttribute(TYPE, 'password');
		expect(field).toBeRequired();
		expect(field).toBeInvalid();
		expect(field).toHaveAccessibleDescription(
			'Mínimo 12 caracteres La contraseña no coincide',
		);
	});

	test('takes other texts, the ones not given staying as they are', async () => {
		renderInput({
			labels: {
				capsLock: 'Mayúsculas activadas',
				hide: undefined,
				show: 'Ver clave',
			},
		});

		const button = screen.getByRole('button', { name: 'Ver clave' });

		await userEvent.click(button);
		press('keyDown', true);

		expect(button).toHaveAttribute('title', HIDE);
		expect(screen.getByText('Mayúsculas activadas')).toBeInTheDocument();
	});

	test.each(['sm', 'md', 'lg'] as const)(
		'renders the size %s; disabled, its button is too',
		(size) => {
			renderInput({ disabled: true, size });

			expect(input()).toBeDisabled();
			expect(toggle()).toBeDisabled();
		},
	);
});
