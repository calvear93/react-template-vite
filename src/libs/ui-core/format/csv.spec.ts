import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../__mocks__/locale.mock.ts';
import {
	CSV_BOM,
	type CsvColumn,
	downloadCsv,
	parseCsv,
	toCsv,
} from './csv.ts';

interface Report {
	amount: number | null;
	folio: string;
	worker: string;
}

inChile();

const COLUMNS: CsvColumn<Report>[] = [
	{ header: 'Folio', value: (report) => report.folio },
	{ header: 'Trabajador', value: (report) => report.worker },
	{ header: 'Monto', value: (report) => report.amount },
];

describe(toCsv, () => {
	// tests
	test('writes a head and a line per row, with semicolons and CRLF', () => {
		const csv = toCsv(
			[
				{ amount: 1_250_000, folio: 'ACH-001', worker: 'Ana Pérez' },
				{ amount: null, folio: 'ACH-002', worker: 'Juan Soto' },
			],
			COLUMNS,
		);

		expect(csv).toBe(
			'Folio;Trabajador;Monto\r\nACH-001;Ana Pérez;1250000\r\nACH-002;Juan Soto;',
		);
	});

	test('quotes a field with the separator, a quote or a line break', () => {
		const csv = toCsv(
			[{ amount: 0, folio: 'A;1', worker: 'Juan "Pancho"\nSoto' }],
			COLUMNS,
		);

		expect(csv.split('\r\n')[1]).toBe('"A;1";"Juan ""Pancho""\nSoto";0');
	});

	test('writes decimals as the language does, without thousands', () => {
		const csv = toCsv(
			[{ amount: 1234.5, folio: 'x', worker: 'y' }],
			COLUMNS,
		);

		expect(csv.endsWith(';1234,5')).toBe(true);
	});

	test('takes the separator and the decimal mark of the locale it is given', () => {
		const csv = toCsv(
			[{ amount: 1234.5, folio: 'x', worker: 'y' }],
			COLUMNS,
			{ locale: 'en' },
		);

		expect(csv).toBe('Folio,Trabajador,Monto\r\nx,y,1234.5');
	});

	test('takes another separator, quoting what holds it', () => {
		const csv = toCsv([{ amount: 1.5, folio: 'x', worker: 'y' }], COLUMNS, {
			separator: ',',
		});

		expect(csv).toBe('Folio,Trabajador,Monto\r\nx,y,"1,5"');
	});

	test('keeps a text that a spreadsheet would run as a formula a text', () => {
		const csv = toCsv(
			[
				{ amount: -5, folio: '=HYPERLINK("x")', worker: '@Ana' },
				{ amount: 1, folio: '+56 9 1234 5678', worker: '-' },
			],
			COLUMNS,
		);
		const [, first, second] = csv.split('\r\n');

		expect(first).toBe('"\'=HYPERLINK(""x"")";\'@Ana;-5');
		expect(second).toBe("'+56 9 1234 5678;'-;1");
	});

	test('leaves formulas alone when asked', () => {
		const csv = toCsv(
			[{ amount: 1, folio: '=1+1', worker: 'y' }],
			COLUMNS,
			{
				escapeFormulas: false,
			},
		);

		expect(csv.split('\r\n')[1]).toBe('=1+1;y;1');
	});

	test('writes a date as its ISO text and anything else as its text', () => {
		const csv = toCsv(
			[{ at: new Date(Date.UTC(2026, 11, 7, 12)), ok: true }],
			[
				{ header: 'Fecha', value: (row) => row.at },
				{ header: 'Vigente', value: (row) => row.ok },
			],
		);

		expect(csv.split('\r\n')[1]).toBe('2026-12-07T12:00:00.000Z;true');
	});
});

describe(parseCsv, () => {
	// tests
	test('reads a head and its rows, the separator found in the first line', () => {
		expect(
			parseCsv('Folio;Monto\r\nACH-001;1.250\r\nACH-002;80\r\n'),
		).toStrictEqual({
			headers: ['Folio', 'Monto'],
			separator: ';',
			rows: [
				['ACH-001', '1.250'],
				['ACH-002', '80'],
			],
		});
	});

	test('finds commas and tabs too, ignoring those inside quotes', () => {
		expect(parseCsv('"a;b",c\n1,2').separator).toBe(',');
		expect(parseCsv('a\tb\n1\t2').rows).toStrictEqual([['1', '2']]);
		expect(parseCsv('"x,y,z";w\n1;2').separator).toBe(';');
	});

	test('takes the separator it is given', () => {
		expect(parseCsv('a,b;c', { separator: ';' }).headers).toStrictEqual([
			'a,b',
			'c',
		]);
	});

	test('reads quoted fields: separators, doubled quotes and line breaks inside', () => {
		const { rows } = parseCsv(
			'Nombre;Nota\n"Soto; Juan";"dice ""hola""\r\ny se va"\n',
		);

		expect(rows).toStrictEqual([['Soto; Juan', 'dice "hola"\r\ny se va']]);
	});

	test('drops the BOM, trims the head and skips blank lines', () => {
		const { headers, rows } = parseCsv(
			`${CSV_BOM} Folio ;Monto\n\nA;1\r\n\r\n`,
		);

		expect(headers).toStrictEqual(['Folio', 'Monto']);
		expect(rows).toStrictEqual([['A', '1']]);
	});

	test('keeps a row as short or as long as the file has it', () => {
		expect(parseCsv('a;b\n1\n1;2;3').rows).toStrictEqual([
			['1'],
			['1', '2', '3'],
		]);
	});

	test('gives nothing for an empty text, and reads an open quote to the end', () => {
		expect(parseCsv('')).toStrictEqual({
			headers: [],
			rows: [],
			separator: ';',
		});
		expect(parseCsv('a\n"open\nend').rows).toStrictEqual([['open\nend']]);
	});

	test('reads back what toCsv writes', () => {
		const csv = toCsv(
			[{ amount: 2.5, folio: 'A;"1"', worker: 'Línea\nnueva' }],
			COLUMNS,
		);

		expect(parseCsv(csv).rows).toStrictEqual([
			['A;"1"', 'Línea\nnueva', '2,5'],
		]);
	});
});

describe(downloadCsv, () => {
	// hooks
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	// tests
	test('downloads the text as a UTF-8 file with its BOM', async () => {
		const create = vi
			.spyOn(URL, 'createObjectURL')
			.mockReturnValue('blob:csv');
		const click = vi
			.spyOn(HTMLAnchorElement.prototype, 'click')
			.mockReturnValue(undefined);

		downloadCsv('denuncias', 'a;b');

		const blob = create.mock.calls[0][0] as Blob;

		expect(click).toHaveBeenCalledOnce();
		expect(blob.type).toBe('text/csv;charset=utf-8');
		await expect(blob.text()).resolves.toBe(`${CSV_BOM}a;b`);
	});

	test('names the file .csv, and frees its URL once the download started', () => {
		vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:csv');
		const revoke = vi
			.spyOn(URL, 'revokeObjectURL')
			.mockReturnValue(undefined);
		const links: HTMLAnchorElement[] = [];

		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
			function (this: HTMLAnchorElement) {
				links.push(this);
			},
		);
		vi.useFakeTimers();
		downloadCsv('denuncias', 'a;b');

		expect(revoke).not.toHaveBeenCalled();

		vi.runAllTimers();

		expect(revoke).toHaveBeenCalledWith('blob:csv');
		expect(links[0]?.getAttribute('download')).toBe('denuncias.csv');
		expect(links[0]?.getAttribute('href')).toBe('blob:csv');
	});

	test('keeps a name that already ends in .csv', () => {
		vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:csv');
		vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
		const click = vi
			.spyOn(HTMLAnchorElement.prototype, 'click')
			.mockImplementation(function (this: HTMLAnchorElement) {
				expect(this.download).toBe('Reporte.CSV');
			});

		downloadCsv('Reporte.CSV', '');

		expect(click).toHaveBeenCalledOnce();
	});
});
