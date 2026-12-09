import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { FileUpload } from './FileUpload.tsx';
import { type FileUploadMultipleProps } from './FileUploadMultiple.tsx';

inChile();

const LABEL = 'Exámenes';
const PDF_TYPE = 'application/pdf';
const PDF_NAME = 'hemograma.pdf';
const PHOTO_NAME = 'radiografia.jpg';
const BOTH = [PDF_NAME, PHOTO_NAME];
const PDF = new File(['%PDF'], PDF_NAME, { type: PDF_TYPE });
const PHOTO = new File(['…'], PHOTO_NAME, { type: 'image/jpeg' });
const SHEET = new File(['a;b'], 'datos.csv', { type: 'text/csv' });
const HEAVY = new File([new Uint8Array(3000)], 'escaner.pdf', {
	type: PDF_TYPE,
});

const renderUpload = (props: Partial<FileUploadMultipleProps> = {}) => {
	const onValueChange = vi.fn();

	render(
		<form aria-label='Trámite'>
			<FileUpload
				label={LABEL}
				multiple
				name='exams'
				onValueChange={onValueChange}
				requirements='PDF o imagen, hasta 5 archivos'
				{...props}
			/>
			<button type='reset'>Limpiar</button>
		</form>,
	);

	return onValueChange;
};

const box = () => screen.getByRole('group', { name: LABEL });
const input = () =>
	screen.getByLabelText<HTMLInputElement>(/^Exámenes/u, {
		selector: 'input',
	});
const sent = () =>
	new FormData(screen.getByRole<HTMLFormElement>('form'))
		.getAll('exams')
		.map((file) => (file as File).name);
const listed = () =>
	within(screen.getByRole('list', { name: 'Archivos elegidos' }))
		.getAllByRole('listitem')
		.map((item) => item.textContent);
/** What the browser's picker does: the files chosen in the input, then its change. */
const pick = (...files: File[]) => {
	const transfer = new DataTransfer();

	for (const file of files) transfer.items.add(file);

	input().files = transfer.files;
	fireEvent.change(input());
};
const drop = (...files: File[]) =>
	fireEvent.drop(box(), { dataTransfer: { files } });

describe('FileUpload with multiple', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('takes several files, lists them and sends them all', () => {
		const onValueChange = renderUpload();

		expect(input()).toHaveAttribute('multiple');

		pick(PDF, PHOTO);

		expect(onValueChange).toHaveBeenLastCalledWith([PDF, PHOTO]);
		expect(screen.getAllByRole('listitem')).toHaveLength(2);
		expect(sent()).toStrictEqual(BOTH);
	});

	test('looks chosen once it has files, and offers to add more', () => {
		renderUpload();
		pick(PDF);

		expect(box()).toHaveAttribute('data-state', 'chosen');
		expect(
			screen.getByRole('button', { name: 'Agregar archivos' }),
		).toBeInTheDocument();
	});

	test('adds a later choice to the list, a file chosen twice once', () => {
		const onValueChange = renderUpload();

		pick(PDF);
		pick(PHOTO, PDF);

		expect(onValueChange).toHaveBeenLastCalledWith([PDF, PHOTO]);
		expect(sent()).toStrictEqual(BOTH);
	});

	test('says why it refuses a file of another kind or too heavy, and keeps the rest', () => {
		renderUpload({ accept: '.pdf,image/*', maxSize: 2048 });

		drop(PDF, SHEET, HEAVY);

		const alert = screen.getByRole('alert');

		expect(alert).toHaveTextContent('«datos.csv» debe ser .pdf,image/*');
		expect(alert).toHaveTextContent('«escaner.pdf» pesa más de');
		expect(sent()).toStrictEqual([PDF_NAME]);
		expect(box()).toHaveAttribute('data-state', 'error');
	});

	test('takes no more than its max, and says so', () => {
		const onValueChange = renderUpload({ maxFiles: 2 });

		drop(PDF, PHOTO, SHEET);

		expect(onValueChange).toHaveBeenLastCalledWith([PDF, PHOTO]);
		expect(screen.getByRole('alert')).toHaveTextContent(
			'Puede adjuntar hasta 2 archivos',
		);
	});

	test('says its max of one in the singular', () => {
		renderUpload({ maxFiles: 1 });

		drop(PDF, PHOTO);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'Puede adjuntar hasta 1 archivo',
		);
	});

	test('tells of a drop as of a choice: a change of its input', () => {
		const onChange = vi.fn();

		renderUpload({ onChange });
		drop(PDF, PHOTO);

		expect(onChange).toHaveBeenCalledOnce();
		expect(sent()).toStrictEqual(BOTH);
	});

	test('takes a file away from the list, the focus back on its button', async () => {
		const onValueChange = renderUpload();

		drop(PDF, PHOTO);
		await userEvent.click(
			screen.getByRole('button', { name: `Quitar ${PDF_NAME}` }),
		);

		expect(onValueChange).toHaveBeenLastCalledWith([PHOTO]);
		expect(sent()).toStrictEqual([PHOTO_NAME]);
		expect(listed()[0]).toContain(PHOTO_NAME);
		expect(
			screen.getByRole('button', { name: 'Agregar archivos' }),
		).toHaveFocus();
	});

	test('waits for files again once its last one is taken away', async () => {
		renderUpload();
		drop(PHOTO);

		await userEvent.click(
			screen.getByRole('button', { name: `Quitar ${PHOTO_NAME}` }),
		);

		expect(screen.queryByRole('list')).not.toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Elegir archivos' }),
		).toHaveFocus();
	});

	test('asks for one file at least in its box when required', () => {
		renderUpload({ required: true });

		expect(screen.getByRole<HTMLFormElement>('form').checkValidity()).toBe(
			false,
		);

		fireEvent.invalid(input());

		expect(screen.getByRole('alert')).toHaveTextContent(
			'Elija al menos un archivo',
		);

		drop(PDF);

		expect(screen.getByRole<HTMLFormElement>('form').checkValidity()).toBe(
			true,
		);
	});

	test('waits for its files again when its form is reset', async () => {
		const onValueChange = renderUpload();

		drop(PDF);
		await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(screen.queryByRole('list')).not.toBeInTheDocument();
		expect(onValueChange).toHaveBeenLastCalledWith([]);
		expect(box()).toHaveAttribute('data-state', 'waiting');
	});

	test('does nothing with a drop while disabled, or a drop of none', () => {
		const onValueChange = renderUpload({ disabled: true });

		fireEvent.dragOver(box());
		expect(box()).not.toHaveAttribute('data-dragging');

		drop(PDF);
		drop();

		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('shows a drag over it, and forgets it when it leaves', () => {
		renderUpload();

		fireEvent.dragOver(box());
		expect(box()).toHaveAttribute('data-dragging', 'true');

		fireEvent.dragLeave(box());
		expect(box()).not.toHaveAttribute('data-dragging');
	});

	test('says what only the server could tell, and takes other texts', () => {
		renderUpload({
			error: 'Un archivo está dañado',
			labels: { choose: 'Adjuntar exámenes' },
			maxFiles: 1,
			messages: { count: ['Máximo {count}', 'Máximo {count}'] },
		});

		drop(PDF, PHOTO);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'Un archivo está dañado',
		);
		expect(screen.getByRole('alert')).toHaveTextContent('Máximo 1');
		expect(
			screen.getByRole('button', { name: 'Agregar archivos' }),
		).toBeInTheDocument();
	});

	test('opens the picker of the browser from its button', async () => {
		renderUpload();

		const click = vi.spyOn(input(), 'click');

		await userEvent.click(
			screen.getByRole('button', { name: 'Elegir archivos' }),
		);

		expect(click).toHaveBeenCalledOnce();
	});

	test('shows how far the upload of each file is, as the app tells it', () => {
		const progress = new Map([[PDF_NAME, 35]]);
		const view = () => (
			<FileUpload
				getProgress={(file) => progress.get(file.name)}
				label={LABEL}
				multiple
			/>
		);
		const { rerender } = render(view());

		pick(PDF, PHOTO);

		// only the file the app is uploading has a bar
		const bars = screen.getAllByRole('progressbar');

		expect(bars).toHaveLength(1);
		expect(bars[0]).toHaveAccessibleName(`Subiendo ${PDF_NAME}`);
		expect(bars[0]).toHaveValue(35);

		progress.delete(PDF_NAME);
		progress.set(PHOTO_NAME, 100);
		rerender(view());

		expect(
			screen.getByRole('progressbar', {
				name: `Subiendo ${PHOTO_NAME}`,
			}),
		).toHaveValue(100);
		expect(screen.getAllByRole('progressbar')).toHaveLength(1);
	});

	test('says an error that is more than a text, its input invalid and described by it', () => {
		renderUpload({
			error: <strong>Un archivo tiene un virus</strong>,
		});

		expect(screen.getByRole('alert')).toHaveTextContent(
			'Un archivo tiene un virus',
		);
		expect(input()).toHaveAttribute('aria-invalid', 'true');
		expect(input()).toHaveAccessibleDescription(
			'PDF o imagen, hasta 5 archivos Un archivo tiene un virus',
		);
	});

	test('takes its name, hint, error and required from its Field', () => {
		render(
			<Field
				error='Adjunte al menos un examen'
				hint='PDF o imagen'
				label={LABEL}
				required
			>
				<FileUpload multiple name='exams' />
			</Field>,
		);

		expect(
			screen.getByRole('group', { name: /^Exámenes/u }),
		).toHaveAttribute('data-state', 'error');
		expect(input()).toBeRequired();
		expect(input()).toHaveAttribute('aria-invalid', 'true');
		expect(input()).toHaveAccessibleDescription(
			'PDF o imagen Adjunte al menos un examen',
		);
		expect(
			screen.getByRole('button', { name: 'Elegir archivos' }),
		).toHaveAccessibleDescription(
			/PDF o imagen Adjunte al menos un examen$/u,
		);
	});
});
