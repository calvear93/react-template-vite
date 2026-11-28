import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import {
	type MaskedPickerFieldOptions,
	useMaskedPickerField,
} from './use-masked-picker-field.hook.ts';

type Problem = 'invalid' | 'required';

const EXPANDED = 'aria-expanded';

/** A code of four digits, written in two pairs: what the field of this spec is for. */
const maskCode = (typed: string) => {
	const digits = typed.replaceAll(/\D/gu, '');

	return [digits.slice(0, 2), digits.slice(2)].filter(Boolean).join('-');
};

const showCode = (value = '') => maskCode(value);

const readCode = (text: string): { value: string; problem?: Problem } => {
	const digits = text.replaceAll('-', '');

	if (!text) return { problem: 'required', value: '' };

	return /^\d{4}$/u.test(digits)
		? { value: digits }
		: { problem: 'invalid', value: '' };
};

type FieldProps = Partial<
	Pick<
		MaskedPickerFieldOptions<Problem>,
		| 'defaultValue'
		| 'mask'
		| 'onChange'
		| 'onKeyDown'
		| 'onValueChange'
		| 'value'
	>
>;

const Field = ({
	defaultValue,
	mask = maskCode,
	onChange,
	onKeyDown,
	onValueChange,
	value,
}: FieldProps) => {
	const root = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const field = useMaskedPickerField({
		defaultValue,
		digits: 4,
		input,
		mask,
		onChange,
		onKeyDown,
		onValueChange,
		read: readCode,
		root,
		show: showCode,
		value,
	});

	return (
		<form aria-label='Datos'>
			<div onBlur={field.handleBlur} ref={root}>
				<input
					aria-label='Código'
					onChange={field.handleChange}
					onKeyDown={field.handleKeyDown}
					ref={input}
					value={field.text}
				/>
				<button
					aria-expanded={field.isOpen}
					onClick={field.toggle}
					type='button'
				>
					Abrir
				</button>
				<output aria-label='Valor'>{field.value}</output>
				<output aria-label='Problema'>{field.problem}</output>
				<button onClick={() => field.pick('56-78')} type='button'>
					Elegir
				</button>
				<button onClick={() => field.pick('56', false)} type='button'>
					Elegir a medias
				</button>
			</div>
			<button type='reset'>Restablecer</button>
		</form>
	);
};

const input = () => screen.getByRole<HTMLInputElement>('textbox');
const opener = () => screen.getByRole('button', { name: 'Abrir' });
const output = (name: string) => screen.getByRole('status', { name });
const reset = () => screen.getByRole('button', { name: 'Restablecer' });

/** What is around the field hears of a key: the dialog it may be in. */
const listenAround = () => {
	const onKeyDown = vi.fn();

	document.addEventListener('keydown', onKeyDown);
	onTestFinished(() => document.removeEventListener('keydown', onKeyDown));

	return onKeyDown;
};

describe(useMaskedPickerField, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('writes its first value as the field shows it', () => {
		render(<Field defaultValue='1234' />);

		expect(input()).toHaveValue('12-34');
		expect(output('Valor')).toHaveTextContent('1234');
	});

	test('shapes what is typed, and tells the value once the text says one', async () => {
		const onChange = vi.fn();
		const onValueChange = vi.fn();

		render(<Field onChange={onChange} onValueChange={onValueChange} />);

		await userEvent.type(input(), '123');

		expect(input()).toHaveValue('12-3');
		expect(onValueChange).not.toHaveBeenCalled();

		await userEvent.type(input(), '4');

		expect(input()).toHaveValue('12-34');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('1234');
		expect(onChange).toHaveBeenCalledTimes(4);
	});

	test('tells its mask where the text was put in', async () => {
		const mask = vi.fn(maskCode);

		render(<Field defaultValue='12' mask={mask} />);

		await userEvent.type(input(), '9', {
			initialSelectionEnd: 1,
			initialSelectionStart: 1,
		});

		expect(mask).toHaveBeenLastCalledWith('192', { end: 2, start: 1 });
		expect(input()).toHaveValue('19-2');
	});

	test('takes no more in a field that is full', async () => {
		const onChange = vi.fn();

		render(<Field defaultValue='1234' onChange={onChange} />);

		await userEvent.type(input(), '5');

		expect(input()).toHaveValue('12-34');
		expect(onChange).not.toHaveBeenCalled();
	});

	test('says what is wrong once the field is left, and no longer when it is right', async () => {
		render(<Field />);

		await userEvent.type(input(), '12');

		expect(output('Problema')).toBeEmptyDOMElement();

		await userEvent.tab({ shift: true });

		expect(output('Problema')).toHaveTextContent('invalid');

		await userEvent.type(input(), '34');

		expect(output('Problema')).toBeEmptyDOMElement();
	});

	test('checks nothing when the field is left as it was', async () => {
		render(<Field />);

		await userEvent.click(input());
		await userEvent.tab({ shift: true });

		expect(output('Problema')).toBeEmptyDOMElement();
	});

	test('shows a value that comes from outside, unless its text says it already', () => {
		const { rerender } = render(<Field value='1234' />);

		rerender(<Field value='5678' />);

		expect(input()).toHaveValue('56-78');

		rerender(<Field value='' />);

		expect(input()).toHaveValue('');
	});

	test('goes back to its first value when its form is reset', async () => {
		const onValueChange = vi.fn();

		render(<Field defaultValue='1234' onValueChange={onValueChange} />);

		await userEvent.clear(input());
		await userEvent.type(input(), '5678');
		await userEvent.click(reset());

		expect(input()).toHaveValue('12-34');
		expect(onValueChange).toHaveBeenLastCalledWith('1234');
	});

	test('opens with Alt + ArrowDown, after the handler of the parent', async () => {
		const onKeyDown = vi.fn();

		render(<Field onKeyDown={onKeyDown} />);

		await userEvent.click(input());
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

		expect(opener()).toHaveAttribute(EXPANDED, 'true');
		expect(onKeyDown).toHaveBeenCalled();
	});

	test('takes Escape for itself only while its panel is open', async () => {
		const onAround = listenAround();

		render(<Field />);

		await userEvent.click(opener());
		await userEvent.click(input());
		onAround.mockClear();
		await userEvent.keyboard('{Escape}');

		expect(opener()).toHaveAttribute(EXPANDED, 'false');
		expect(input()).toHaveFocus();
		expect(onAround).not.toHaveBeenCalled();

		// closed, the key is for whatever is around: the dialog the field is in
		await userEvent.keyboard('{Escape}');

		expect(onAround).toHaveBeenCalledOnce();
	});

	test('closes when the focus leaves the field and its panel', async () => {
		render(<Field />);

		await userEvent.click(opener());
		await userEvent.click(reset());

		expect(opener()).toHaveAttribute(EXPANDED, 'false');
	});

	test('takes what is picked, closes and gives the focus back to the field', async () => {
		const onValueChange = vi.fn();

		render(<Field onValueChange={onValueChange} />);

		await userEvent.click(opener());
		await userEvent.click(screen.getByRole('button', { name: 'Elegir' }));

		expect(input()).toHaveValue('56-78');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('5678');
		expect(opener()).toHaveAttribute(EXPANDED, 'false');
		expect(input()).toHaveFocus();
	});

	test('stays open on a pick that is not the last word', async () => {
		render(<Field />);

		await userEvent.click(opener());
		await userEvent.click(
			screen.getByRole('button', { name: 'Elegir a medias' }),
		);

		expect(input()).toHaveValue('56');
		expect(opener()).toHaveAttribute(EXPANDED, 'true');
		// what was picked is not checked as what was typed is
		expect(output('Problema')).toBeEmptyDOMElement();
	});
});
