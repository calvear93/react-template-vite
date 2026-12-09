import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { FileUpload, type FileUploadProps } from './FileUpload.tsx';

inChile();

const PDF_TYPE = 'application/pdf';
const STATE = 'data-state';
const PDF_NAME = 'licencia.pdf';
const PDF = new File(['%PDF'], PDF_NAME, { type: PDF_TYPE });
const PHOTO = new File(['…'], 'Foto.JPG', { type: 'image/jpeg' });
const SHEET = new File(['a;b'], 'datos.csv', { type: 'text/csv' });

const renderUpload = (props: Partial<FileUploadProps> = {}) => {
	const onValueChange = vi.fn();

	render(
		<form aria-label='Trámite'>
			<FileUpload
				label='Licencia médica'
				name='license'
				onValueChange={onValueChange}
				requirements='PDF o imagen, hasta 5 MB'
				{...props}
			/>
			<button type='reset'>Limpiar</button>
		</form>,
	);

	return onValueChange;
};

const box = () => screen.getByRole('group', { name: 'Licencia médica' });
const input = () =>
	screen.getByLabelText<HTMLInputElement>(/^Licencia médica/u, {
		selector: 'input',
	});
const choose = () => screen.getByRole('button', { name: 'Elegir archivo' });
const change = () => screen.getByRole('button', { name: 'Cambiar archivo' });
const drop = (...files: File[]) =>
	fireEvent.drop(box(), { dataTransfer: { files } });

// the picker of the browser takes any file when it is told to show them all
const user = userEvent.setup({ applyAccept: false });

describe(FileUpload, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('says which document it waits for and what it must be', () => {
		const ref = createRef<HTMLInputElement>();

		renderUpload({ className: 'extra', ref });

		expect(box()).toHaveClass('extra');
		expect(box()).toHaveAttribute(STATE, 'waiting');
		expect(ref.current).toBe(input());
		expect(input()).toHaveAttribute('name', 'license');
		expect(choose()).toHaveAccessibleDescription(
			'Licencia médica PDF o imagen, hasta 5 MB',
		);
	});

	test('opens the picker of the browser from its button', async () => {
		renderUpload({ requirements: undefined });

		const onClick = vi.fn();

		input().addEventListener('click', onClick);
		await user.click(choose());

		expect(onClick).toHaveBeenCalledOnce();
		expect(choose()).toHaveAccessibleDescription('Licencia médica');
	});

	test('shows the file chosen, and offers to change it', async () => {
		const onChange = vi.fn();
		const onValueChange = renderUpload({ onChange });

		await user.upload(input(), PDF);

		expect(screen.getByText(PDF_NAME)).toBeVisible();
		expect(box()).toHaveAttribute(STATE, 'chosen');
		expect(change()).toBeVisible();
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(PDF);
		expect(onChange).toHaveBeenCalledOnce();
	});

	test.each([
		['.pdf', PDF],
		['.csv, .jpg', PHOTO],
		['image/*', PHOTO],
		['application/pdf,text/csv', SHEET],
		[undefined, SHEET],
	])('takes with accept=%j a file that fits', async (accept, file) => {
		const onValueChange = renderUpload({ accept });

		await user.upload(input(), file);

		expect(box()).toHaveAttribute(STATE, 'chosen');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(file);
	});

	test.each([
		['.pdf', PHOTO],
		['image/*', PDF],
		[PDF_TYPE, SHEET],
	])(
		'refuses with accept=%j a file that does not fit: shown, said, not sent',
		async (accept, file) => {
			const onValueChange = renderUpload({ accept });

			await user.upload(input(), file);

			expect(screen.getByRole('alert')).toHaveTextContent(
				`El archivo debe ser ${accept}`,
			);
			expect(screen.getByText(file.name)).toBeVisible();
			expect(box()).toHaveAttribute(STATE, 'error');
			expect(input().files).toHaveLength(0);
			expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
		},
	);

	test('describes its button with what is wrong', async () => {
		renderUpload({ accept: '.pdf' });

		await user.upload(input(), PHOTO);

		expect(change()).toHaveAccessibleDescription(
			'Licencia médica PDF o imagen, hasta 5 MB El archivo debe ser .pdf',
		);
	});

	test('takes the file away, the focus back on its button', async () => {
		const onValueChange = renderUpload();

		await user.upload(input(), PDF);
		await user.click(
			screen.getByRole('button', { name: 'Quitar archivo' }),
		);

		expect(screen.queryByText(PDF_NAME)).not.toBeInTheDocument();
		expect(box()).toHaveAttribute(STATE, 'waiting');
		expect(input().files).toHaveLength(0);
		expect(onValueChange).toHaveBeenLastCalledWith(null);
		expect(choose()).toHaveFocus();
	});

	test('asks for a required file in its box, the focus on its button', async () => {
		renderUpload({ required: true });

		expect(input()).toBeRequired();
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();

		fireEvent.invalid(input());

		expect(screen.getByRole('alert')).toHaveTextContent('Elija un archivo');
		expect(choose()).toHaveFocus();

		await user.upload(input(), PDF);

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	test('takes a file dropped on it', () => {
		const onValueChange = renderUpload({ accept: '.pdf' });

		fireEvent.dragOver(box());

		expect(box()).toHaveAttribute('data-dragging', 'true');

		drop(PDF);

		expect(box()).not.toHaveAttribute('data-dragging');
		expect(screen.getByText(PDF_NAME)).toBeVisible();
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(PDF);
	});

	test('tells of a file dropped on it as of one that is chosen: a change of its input', () => {
		const dropped: (File | undefined)[] = [];
		const onFormChange = vi.fn();

		renderUpload({
			onChange: (event) => dropped.push(event.target.files?.[0]),
		});
		screen.getByRole('form').addEventListener('change', onFormChange);

		drop(PDF);

		expect(dropped).toStrictEqual([PDF]);
		expect(onFormChange).toHaveBeenCalledOnce();
	});

	test('tells of a file taken away too', async () => {
		const onChange = vi.fn();
		const onFormChange = vi.fn();
		const onValueChange = renderUpload({ onChange });

		await user.upload(input(), PDF);
		screen.getByRole('form').addEventListener('change', onFormChange);
		await user.click(
			screen.getByRole('button', { name: 'Quitar archivo' }),
		);

		expect(onChange).toHaveBeenCalledTimes(2);
		expect(onFormChange).toHaveBeenCalledOnce();
		expect(onValueChange).toHaveBeenCalledTimes(2);
		expect(onValueChange).toHaveBeenLastCalledWith(null);
	});

	test('forgets a file that was dragged away', () => {
		renderUpload();

		fireEvent.dragOver(box());
		fireEvent.dragLeave(box());

		expect(box()).not.toHaveAttribute('data-dragging');
	});

	test('refuses several files dropped at once, and a drop of none', () => {
		const onChange = vi.fn();
		const onValueChange = renderUpload({ onChange });

		drop();

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();

		drop(PDF, PHOTO);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'Suelte un solo archivo',
		);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onChange).not.toHaveBeenCalled();
	});

	test('does nothing while disabled', () => {
		const onValueChange = renderUpload({ disabled: true });

		fireEvent.dragOver(box());
		drop(PDF);

		expect(choose()).toBeDisabled();
		expect(input()).toBeDisabled();
		expect(box()).toHaveAttribute('data-disabled');
		expect(box()).not.toHaveAttribute('data-dragging');
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('tells of no file dropped on it while disabled', () => {
		const onChange = vi.fn();
		const onFormChange = vi.fn();

		renderUpload({ disabled: true, onChange });
		screen.getByRole('form').addEventListener('change', onFormChange);

		drop(PDF);

		expect(onChange).not.toHaveBeenCalled();
		expect(onFormChange).not.toHaveBeenCalled();
		expect(input().files).toHaveLength(0);
	});

	test('says what only the server could tell', async () => {
		renderUpload({ error: 'El archivo pesa más de 5 MB' });

		await user.upload(input(), PDF);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'El archivo pesa más de 5 MB',
		);
		expect(box()).toHaveAttribute(STATE, 'error');
	});

	test('waits for its file again when its form is reset', async () => {
		const onValueChange = renderUpload({ accept: '.pdf' });

		await user.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(onValueChange).not.toHaveBeenCalled();

		await user.upload(input(), PDF);
		await user.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(screen.queryByText(PDF_NAME)).not.toBeInTheDocument();
		expect(onValueChange).toHaveBeenLastCalledWith(null);
		expect(box()).toHaveAttribute(STATE, 'waiting');
	});

	test('takes other texts', async () => {
		renderUpload({
			id: 'license',
			accept: '.pdf',
			labels: { choose: 'Subir licencia' },
			messages: { type: 'Solo {accept}' },
		});

		expect(
			screen.getByRole('button', { name: 'Subir licencia' }),
		).toBeVisible();
		expect(input()).toHaveAttribute('id', 'license');

		await user.upload(input(), PHOTO);

		expect(screen.getByRole('alert')).toHaveTextContent('Solo .pdf');
	});

	test('says its own message for one given as undefined, and its own label', async () => {
		renderUpload({
			accept: '.pdf',
			labels: { remove: undefined },
			messages: { type: undefined },
		});

		await user.upload(input(), PHOTO);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'El archivo debe ser .pdf',
		);
	});

	test('refuses a file heavier than its max size: shown with why, never sent', async () => {
		const heavy = new File([new Uint8Array(3000)], 'escaner.pdf', {
			type: PDF_TYPE,
		});
		const onValueChange = renderUpload({ maxSize: 2048 });

		await user.upload(input(), heavy);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'El archivo pesa más de 2 kB',
		);
		expect(screen.getByText('escaner.pdf')).toBeInTheDocument();
		expect(box()).toHaveAttribute(STATE, 'error');
		expect(input().files).toHaveLength(0);
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
	});

	test('takes a file within its max size in the place of one that was too heavy', async () => {
		const onValueChange = renderUpload({ maxSize: 2048 });

		await user.upload(
			input(),
			new File([new Uint8Array(3000)], 'escaner.pdf', { type: PDF_TYPE }),
		);
		await user.upload(input(), PDF);

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
		expect(box()).toHaveAttribute(STATE, 'chosen');
		expect(onValueChange).toHaveBeenLastCalledWith(PDF);
	});

	test('says its size in other words when those are given', () => {
		renderUpload({
			maxSize: 1,
			messages: { size: 'Máximo {size}' },
		});

		drop(PDF);

		expect(screen.getByRole('alert')).toHaveTextContent('Máximo 1 byte');
	});

	test('shows how far the upload of its file is, as the app tells it', async () => {
		const view = (progress?: number) => (
			<FileUpload label='Licencia médica' progress={progress} />
		);
		const { rerender } = render(view(40));

		// no file, nothing to upload
		expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

		await user.upload(input(), PDF);

		const bar = screen.getByRole('progressbar', {
			name: 'Subiendo archivo',
		});

		expect(bar).toHaveValue(40);

		rerender(view(100));

		expect(screen.getByRole('progressbar')).toHaveValue(100);

		// done: the app tells of no progress
		rerender(view());

		expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
		expect(screen.getByText(PDF_NAME)).toBeInTheDocument();
	});

	test('shows no progress of a file that cannot be taken', async () => {
		renderUpload({ accept: '.pdf', progress: 10 });

		await user.upload(input(), SHEET);

		expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
	});

	test('says an error that is more than a text, its input invalid and described by it', () => {
		renderUpload({
			error: (
				<>
					No se pudo leer. <a href='/ayuda'>Ver ayuda</a>
				</>
			),
		});

		expect(screen.getByRole('alert')).toHaveTextContent(
			'No se pudo leer. Ver ayuda',
		);
		expect(screen.getByRole('link', { name: 'Ver ayuda' })).toBeVisible();
		expect(input()).toHaveAttribute('aria-invalid', 'true');
		expect(input()).toHaveAccessibleDescription(
			'PDF o imagen, hasta 5 MB No se pudo leer. Ver ayuda',
		);
		expect(choose()).toHaveAccessibleDescription(
			'Licencia médica PDF o imagen, hasta 5 MB No se pudo leer. Ver ayuda',
		);
	});

	test('is neither invalid nor required until it is told', () => {
		renderUpload();

		expect(input()).not.toHaveAttribute('aria-invalid');
		expect(input()).not.toBeRequired();
	});

	test('takes its name, hint, error and required from its Field', () => {
		render(
			<Field
				error='Adjunte la licencia'
				hint='PDF de hasta 5 MB'
				label='Licencia médica'
				required
			>
				<FileUpload name='license' />
			</Field>,
		);

		const group = screen.getByRole('group', { name: /^Licencia médica/u });
		const field = screen.getByLabelText<HTMLInputElement>(
			/^Licencia médica/u,
			{ selector: 'input' },
		);

		// one label: the Field's
		expect(screen.getAllByText(/^Licencia médica/u)).toHaveLength(1);
		expect(group).toHaveAttribute(STATE, 'error');
		expect(field).toBeRequired();
		expect(field).toBeInvalid();
		expect(field).toHaveAccessibleDescription(
			'PDF de hasta 5 MB Adjunte la licencia',
		);
	});

	test('describes its button with the hint and the error of its Field', () => {
		render(
			<Field
				error='Adjunte la licencia'
				hint='PDF de hasta 5 MB'
				label='Licencia médica'
			>
				<FileUpload />
			</Field>,
		);

		expect(choose()).toHaveAccessibleDescription(
			/^Licencia médica.*PDF de hasta 5 MB Adjunte la licencia$/u,
		);
	});

	test('keeps its own messages apart from the ones of its Field', async () => {
		render(
			<Field error='Adjunte la licencia' label='Licencia médica'>
				<FileUpload accept='.pdf' />
			</Field>,
		);

		const field = screen.getByLabelText<HTMLInputElement>(
			/^Licencia médica/u,
			{ selector: 'input' },
		);

		await user.upload(field, SHEET);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'El archivo debe ser .pdf',
		);
		expect(field).toHaveAccessibleDescription(
			'El archivo debe ser .pdf Adjunte la licencia',
		);
		// its own error has an id of its own: never the one of the Field's
		expect(screen.getByRole('alert').id).not.toBe(
			screen.getByText('Adjunte la licencia').id,
		);
	});
});
