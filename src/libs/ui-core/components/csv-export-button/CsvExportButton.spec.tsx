import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { CSV_BOM, type CsvColumn } from '../../format/csv.ts';
import { CsvExportButton } from './CsvExportButton.tsx';

inChile();

interface Report {
	folio: string;
	worker: string;
}

const REPORTS: Report[] = [
	{ folio: 'ACH-001', worker: 'Ana Pérez' },
	{ folio: 'ACH-002', worker: 'Juan Soto' },
];

const COLUMNS: CsvColumn<Report>[] = [
	{ header: 'Folio', value: (report) => report.folio },
	{ header: 'Trabajador', value: (report) => report.worker },
];

const EXPORT = 'Exportar CSV';

/** What was downloaded: the name and the text of each file, BOM left out. */
const watchDownloads = () => {
	const files: { name: string; text: Promise<string> }[] = [];
	const blobs = new Map<string, Blob>();

	vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
		const url = `blob:${blobs.size}`;

		blobs.set(url, blob as Blob);

		return url;
	});
	vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
	vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
		this: HTMLAnchorElement,
	) {
		files.push({
			name: this.download,
			text: blobs.get(this.href)?.text() ?? Promise.resolve(''),
		});
	});

	return files;
};

describe(CsvExportButton, () => {
	// hooks
	let files: ReturnType<typeof watchDownloads>;

	beforeEach(() => {
		files = watchDownloads();
	});

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('downloads the rows as a CSV file', async () => {
		render(
			<CsvExportButton
				columns={COLUMNS}
				filename='denuncias'
				rows={REPORTS}
			/>,
		);

		await userEvent.click(screen.getByRole('button', { name: EXPORT }));

		expect(files).toHaveLength(1);
		expect(files[0].name).toBe('denuncias.csv');
		await expect(files[0].text).resolves.toBe(
			`${CSV_BOM}Folio;Trabajador\r\nACH-001;Ana Pérez\r\nACH-002;Juan Soto`,
		);
	});

	test('waits for rows that come from an API, busy meanwhile', async () => {
		let finish: (rows: Report[]) => void = vi.fn();
		const load = vi.fn(
			() =>
				new Promise<Report[]>((resolve) => {
					finish = resolve;
				}),
		);

		render(
			<CsvExportButton
				columns={COLUMNS}
				filename='todas'
				options={{ separator: ',' }}
				rows={load}
			/>,
		);

		await userEvent.click(screen.getByRole('button', { name: EXPORT }));

		expect(screen.getByRole('button', { name: EXPORT })).toHaveAttribute(
			'aria-busy',
			'true',
		);
		expect(files).toHaveLength(0);

		await act(() => finish(REPORTS.slice(0, 1)));

		expect(load).toHaveBeenCalledOnce();
		await expect(files[0].text).resolves.toBe(
			`${CSV_BOM}Folio,Trabajador\r\nACH-001,Ana Pérez`,
		);
		expect(
			screen.getByRole('button', { name: EXPORT }),
		).not.toHaveAttribute('aria-busy');
	});

	test('hands an error to onError and is ready again', async () => {
		const failure = new Error('sin conexión');
		const onError = vi.fn();

		render(
			<CsvExportButton
				columns={COLUMNS}
				filename='todas'
				onError={onError}
				rows={() => Promise.reject(failure)}
			>
				Descargar
			</CsvExportButton>,
		);

		await userEvent.click(
			screen.getByRole('button', { name: 'Descargar' }),
		);

		await waitFor(() =>
			expect(onError).toHaveBeenCalledExactlyOnceWith(failure),
		);
		expect(files).toHaveLength(0);
		expect(
			screen.getByRole('button', { name: 'Descargar' }),
		).not.toHaveAttribute('aria-busy');
	});

	test('takes the look of a button', () => {
		render(
			<CsvExportButton
				className='extra'
				columns={COLUMNS}
				filename='x'
				rows={[]}
				size='md'
				variant='ghost'
			/>,
		);

		expect(screen.getByRole('button', { name: EXPORT })).toHaveClass(
			'extra',
		);
	});
});
