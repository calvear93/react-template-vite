import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { compareColumns } from './import-preview.model.ts';

inChile();

describe(compareColumns, () => {
	// tests
	test('sorts the columns into found, missing and unexpected', () => {
		expect(
			compareColumns(
				[
					'RUT',
					'Nombre',
					{ name: 'Teléfono', required: false },
					'Fecha',
				],
				['rut', 'NOMBRE', 'Comuna'],
			),
		).toStrictEqual({
			found: ['RUT', 'Nombre'],
			unexpected: ['Comuna'],
			missing: [
				{ name: 'Teléfono', required: false },
				{ name: 'Fecha', required: true },
			],
		});
	});

	test('matches titles accents, case and spaces aside', () => {
		expect(
			compareColumns(['Fecha de ingreso'], ['  fecha   DE  Ingreso '])
				.found,
		).toStrictEqual(['Fecha de ingreso']);
		expect(
			compareColumns(['Teléfono'], ['telefono']).missing,
		).toStrictEqual([]);
	});

	test('leaves an empty title out of the unexpected', () => {
		expect(
			compareColumns(['RUT'], ['RUT', '', ' ']).unexpected,
		).toStrictEqual([]);
	});
});
