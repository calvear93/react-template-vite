import { cleanup, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { ImportPreview, type ImportPreviewProps } from './ImportPreview.tsx';

inChile();

const COLUMNS: ImportPreviewProps['columns'] = [
	'RUT',
	'Nombre',
	{ name: 'Teléfono', required: false },
];

const HEADERS = ['rut', 'Nombre', 'Comuna'];

const ROWS = [
	['12.345.678-5', 'Ana Pérez', 'Ñuñoa'],
	['9.876.543-3', 'Juan Soto', 'Maipú'],
	['11.111.111-1', 'Rosa Díaz', 'Puente Alto'],
];

const ERRORS = [
	{ column: 'RUT', message: 'dígito verificador inválido', row: 3 },
	{ message: 'fila incompleta', row: 4 },
	{ column: 'Nombre', message: 'vacío', row: 7 },
];

const renderPreview = (props: Partial<ImportPreviewProps> = {}) =>
	render(
		<ImportPreview
			columns={COLUMNS}
			data-testid='preview'
			headers={HEADERS}
			rows={ROWS}
			{...props}
		/>,
	);

const list = (name: string) => within(screen.getByRole('list', { name }));

describe(ImportPreview, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('says how many rows and columns the file has', () => {
		renderPreview();

		expect(screen.getByText('3 filas · 3 columnas')).toBeInTheDocument();
	});

	test('shows the columns found, missing and unexpected, each said in words', () => {
		renderPreview();

		expect(
			list('Columnas encontradas')
				.getAllByRole('listitem')
				.map((item) => item.textContent),
		).toStrictEqual(['RUT', 'Nombre']);
		expect(
			list('Columnas faltantes').getByText('Teléfono (opcional)'),
		).toBeInTheDocument();
		expect(
			list('Columnas no esperadas').getByText('Comuna'),
		).toBeInTheDocument();
	});

	test('marks a required column missing, and the file as not ready', () => {
		renderPreview({ headers: ['Nombre'], rows: [['Ana']] });

		expect(
			list('Columnas faltantes').getByText('RUT (obligatoria)'),
		).toBeInTheDocument();
		expect(screen.getByTestId('preview')).toHaveAttribute(
			'data-state',
			'invalid',
		);
		expect(
			screen.queryByRole('list', { name: 'Columnas no esperadas' }),
		).not.toBeInTheDocument();
	});

	test('shows a sample of the rows with their line in the file', () => {
		renderPreview({ sampleSize: 2 });

		const table = screen.getByRole('table', {
			name: 'Primeras 2 de 3 filas',
		});

		expect(
			within(table)
				.getAllByRole('columnheader')
				.map((th) => th.textContent),
		).toStrictEqual(['Fila', 'rut', 'Nombre', 'Comuna']);
		expect(within(table).getAllByRole('row')).toHaveLength(3);
		expect(within(table).getByText('Juan Soto')).toBeInTheDocument();
		// the head is the first line of the file
		expect(within(table).getAllByRole('row')[1]).toHaveTextContent(/^2/u);
	});

	test('names the sample whole when every row is in it', () => {
		renderPreview();

		expect(
			screen.getByRole('table', { name: 'Las 3 filas' }),
		).toBeInTheDocument();
	});

	test('lists the errors up to a cap, and says how many more there are', () => {
		renderPreview({ errors: ERRORS, maxErrors: 2 });

		const alert = within(screen.getByRole('alert'));

		expect(alert.getByText('3 errores')).toBeInTheDocument();
		expect(
			alert.getAllByRole('listitem').map((item) => item.textContent),
		).toStrictEqual([
			'Fila 3 · RUT: dígito verificador inválido',
			'Fila 4: fila incompleta',
		]);
		expect(alert.getByText('… y 1 más')).toBeInTheDocument();
		expect(screen.getByTestId('preview')).toHaveAttribute(
			'data-state',
			'invalid',
		);
	});

	test('counts the errors the app left out of the list', () => {
		renderPreview({ errors: ERRORS.slice(0, 1), totalErrors: 40 });

		const alert = within(screen.getByRole('alert'));

		expect(alert.getByText('40 errores')).toBeInTheDocument();
		expect(alert.getByText('… y 39 más')).toBeInTheDocument();
	});

	test('says the file is ready when nothing is wrong', () => {
		renderPreview({ errors: [] });

		expect(screen.getByTestId('preview')).toHaveAttribute(
			'data-state',
			'ready',
		);
		expect(
			screen.getByText('El archivo está listo para importar'),
		).toBeInTheDocument();
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	test('says a file without rows has nothing to import', () => {
		renderPreview({ rows: [] });

		expect(
			screen.getByText('El archivo no tiene filas'),
		).toBeInTheDocument();
		expect(screen.queryByRole('table')).not.toBeInTheDocument();
		expect(screen.getByTestId('preview')).toHaveAttribute(
			'data-state',
			'invalid',
		);
	});

	test('takes its own texts, its class and its ref', () => {
		const ref = createRef<HTMLDivElement>();

		renderPreview({
			className: 'extra',
			labels: { found: 'Reconocidas', ready: undefined },
			ref,
		});

		expect(
			screen.getByRole('list', { name: 'Reconocidas' }),
		).toBeInTheDocument();
		expect(
			screen.getByText('El archivo está listo para importar'),
		).toBeInTheDocument();
		expect(ref.current).toBe(screen.getByTestId('preview'));
		expect(ref.current).toHaveClass('extra');
	});
});
