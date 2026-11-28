import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { TagsInput } from './TagsInput.tsx';

inChile();

const box = () => screen.getByRole('textbox', { name: 'Palabras clave' });

const tags = () =>
	screen.queryAllByRole('listitem').map((item) => item.textContent);

const Controlled = () => {
	const [value, setValue] = useState<readonly string[]>(['lumbago']);

	return (
		<>
			<TagsInput
				aria-label='Palabras clave'
				onValueChange={setValue}
				value={value}
			/>
			<output>{value.join('|')}</output>
		</>
	);
};

describe(TagsInput, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('adds a tag with Enter and with a comma, trimmed, and says so', async () => {
		const onValueChange = vi.fn();

		render(
			<TagsInput
				aria-label='Palabras clave'
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.type(box(), '  lumbago {Enter}esguince,');

		expect(tags()).toStrictEqual(['lumbago', 'esguince']);
		expect(box()).toHaveValue('');
		expect(onValueChange).toHaveBeenLastCalledWith(['lumbago', 'esguince']);
		expect(screen.getByRole('status')).toHaveTextContent(
			'Agregado: esguince',
		);
	});

	test('lets Enter reach its form while nothing is typed', async () => {
		const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

		render(
			<form onSubmit={(event) => onSubmit(event.nativeEvent)}>
				<TagsInput aria-label='Palabras clave' />
			</form>,
		);

		await userEvent.type(box(), 'lumbago{Enter}');
		expect(onSubmit).not.toHaveBeenCalled();

		await userEvent.type(box(), '{Enter}');
		expect(onSubmit).toHaveBeenCalledOnce();
	});

	test('refuses a tag it already has, accents and case aside', async () => {
		render(
			<TagsInput
				aria-label='Palabras clave'
				defaultValue={['Esguince']}
			/>,
		);

		await userEvent.type(box(), 'esguínce{Enter}');

		expect(tags()).toStrictEqual(['Esguince']);
		expect(box()).toHaveValue('esguínce');
		expect(box()).toHaveAccessibleDescription(
			'«esguínce» ya está en la lista',
		);
		expect(box()).toBeInvalid();
	});

	test('refuses what validate rejects, with its message, and clears it as the text changes', async () => {
		render(
			<TagsInput
				aria-label='Palabras clave'
				validate={(tag) =>
					tag.length < 3 ? 'Escriba al menos 3 letras' : undefined
				}
			/>,
		);

		await userEvent.type(box(), 'ab{Enter}');

		expect(tags()).toStrictEqual([]);
		expect(box()).toHaveAccessibleDescription('Escriba al menos 3 letras');

		await userEvent.type(box(), 'c');

		expect(box()).not.toHaveAccessibleDescription();
	});

	test('takes no more than maxTags', async () => {
		render(
			<TagsInput
				aria-label='Palabras clave'
				defaultValue={['uno', 'dos']}
				maxTags={2}
			/>,
		);

		await userEvent.type(box(), 'tres{Enter}');

		expect(tags()).toStrictEqual(['uno', 'dos']);
		expect(box()).toHaveAccessibleDescription('Máximo 2 elementos');
	});

	test('removes the last tag with Backspace in an empty box, and any with its button', async () => {
		render(
			<TagsInput
				aria-label='Palabras clave'
				defaultValue={['uno', 'dos', 'tres']}
			/>,
		);

		await userEvent.click(box());
		await userEvent.keyboard('{Backspace}');
		await userEvent.click(
			screen.getByRole('button', { name: 'Quitar uno' }),
		);

		expect(tags()).toStrictEqual(['dos']);
		expect(screen.getByRole('status')).toHaveTextContent('Quitado: uno');
		expect(box()).toHaveFocus();
	});

	test('keeps the text typed when Backspace has a letter to erase', async () => {
		render(
			<TagsInput aria-label='Palabras clave' defaultValue={['uno']} />,
		);

		await userEvent.type(box(), 'ab{Backspace}');

		expect(tags()).toStrictEqual(['uno']);
		expect(box()).toHaveValue('a');
	});

	test('splits what is pasted on commas, semicolons and lines, leaving back what it refused', async () => {
		render(
			<TagsInput
				aria-label='Palabras clave'
				defaultValue={['uno']}
				validate={(tag) => (tag === 'mal' ? 'No vale' : undefined)}
			/>,
		);

		await userEvent.click(box());
		await userEvent.paste('dos, tres;\nmal, uno,,');

		expect(tags()).toStrictEqual(['uno', 'dos', 'tres']);
		expect(box()).toHaveValue('mal');
		expect(box()).toHaveAccessibleDescription('No vale');
	});

	test('lets a paste of one word be typed as usual', async () => {
		render(<TagsInput aria-label='Palabras clave' />);

		await userEvent.click(box());
		await userEvent.paste('lumbago');

		expect(tags()).toStrictEqual([]);
		expect(box()).toHaveValue('lumbago');
	});

	test('adds what was typed when the box is left', async () => {
		render(<TagsInput aria-label='Palabras clave' />);

		await userEvent.type(box(), 'lumbago');
		await userEvent.tab();

		expect(tags()).toStrictEqual(['lumbago']);
	});

	test('sends one value per tag with its form, and goes back to its first ones on a reset', async () => {
		render(
			<form aria-label='Ficha'>
				<TagsInput
					aria-label='Palabras clave'
					defaultValue={['uno']}
					name='keywords'
				/>
				<button type='reset'>Limpiar</button>
			</form>,
		);

		await userEvent.type(box(), 'dos{Enter}pendiente');

		const form = screen.getByRole('form', { name: 'Ficha' });

		expect(
			new FormData(form as HTMLFormElement).getAll('keywords'),
		).toStrictEqual(['uno', 'dos']);

		await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(tags()).toStrictEqual(['uno']);
		expect(box()).toHaveValue('');
	});

	test('follows a controlled value', async () => {
		render(<Controlled />);

		await userEvent.type(box(), 'esguince{Enter}');
		await userEvent.click(
			screen.getByRole('button', { name: 'Quitar lumbago' }),
		);

		expect(tags()).toStrictEqual(['esguince']);
		expect(
			screen.getByText('esguince', { selector: 'output' }),
		).toBeInTheDocument();
	});

	test('takes its label, hint and error from a Field, and asks for one tag when required', async () => {
		render(
			<form aria-label='Ficha'>
				<Field
					error='Agregue un diagnóstico'
					hint='Separe con coma'
					label='Diagnósticos'
					required
				>
					<TagsInput />
				</Field>
			</form>,
		);

		const input = screen.getByRole('textbox', { name: /Diagnósticos/u });

		expect(input).toHaveAccessibleDescription(
			'Separe con coma Agregue un diagnóstico',
		);
		expect(input).toBeInvalid();
		expect(input).toBeRequired();
		expect((input as HTMLInputElement).validationMessage).toBe(
			'Agregue al menos uno',
		);

		await userEvent.type(input, 'lumbago{Enter}');

		expect((input as HTMLInputElement).validationMessage).toBe('');
	});

	test('names the list of tags and their remove buttons with the texts given', () => {
		render(
			<TagsInput
				aria-label='Palabras clave'
				defaultValue={['uno']}
				labels={{ list: 'Elegidas', remove: (tag) => `Sacar ${tag}` }}
			/>,
		);

		expect(
			screen.getByRole('list', { name: 'Elegidas' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Sacar uno' }),
		).toBeInTheDocument();
	});

	test('draws no list while it has no tags', () => {
		render(<TagsInput aria-label='Palabras clave' />);

		expect(screen.queryByRole('list')).not.toBeInTheDocument();
	});

	test('can neither add nor remove while disabled', () => {
		render(
			<TagsInput
				aria-label='Palabras clave'
				defaultValue={['uno']}
				disabled
				name='keywords'
			/>,
		);

		expect(box()).toBeDisabled();
		expect(
			screen.queryByRole('button', { name: 'Quitar uno' }),
		).not.toBeInTheDocument();
		expect(tags()).toStrictEqual(['uno']);
	});

	test('puts the caret in its box on a press beside the tags, and passes its ref to it', async () => {
		const ref = createRef<HTMLInputElement>();

		render(
			<TagsInput
				aria-label='Palabras clave'
				defaultValue={['uno']}
				ref={ref}
			/>,
		);

		await userEvent.click(screen.getByText('uno'));

		expect(box()).toHaveFocus();
		expect(ref.current).toBe(box());
	});

	test('leaves the caret alone on a press on a disabled box', async () => {
		render(
			<TagsInput
				aria-label='Palabras clave'
				defaultValue={['uno']}
				disabled
			/>,
		);

		await userEvent.click(screen.getByText('uno'));

		expect(box()).not.toHaveFocus();
	});

	test('runs the handlers of its box it was given', () => {
		const onKeyDown = vi.fn();
		const onBlur = vi.fn();
		const onPaste = vi.fn();

		render(
			<TagsInput
				aria-label='Palabras clave'
				onBlur={onBlur}
				onKeyDown={onKeyDown}
				onPaste={onPaste}
			/>,
		);

		fireEvent.keyDown(box(), { key: 'a' });
		fireEvent.paste(box(), { clipboardData: { getData: () => 'x' } });
		fireEvent.blur(box());

		expect(onKeyDown).toHaveBeenCalledOnce();
		expect(onPaste).toHaveBeenCalledOnce();
		expect(onBlur).toHaveBeenCalledOnce();
	});
});
