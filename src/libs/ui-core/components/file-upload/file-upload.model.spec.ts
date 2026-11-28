import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { formatFileSize, isAccepted, isSameFile } from './file-upload.model.ts';

inChile();

const PDF = new File(['%PDF'], 'licencia.pdf', { type: 'application/pdf' });
const PHOTO = new File(['…'], 'Foto.JPG', { type: 'image/jpeg' });
/** A file of a type the browser does not know: it says none. */
const UNTYPED = new File(['MZ'], 'setup.exe');

/** A size as the kit writes it in a unit (its spaces are the locale's). */
const written = (value: number, unit: string) =>
	new Intl.NumberFormat('es-CL', {
		maximumFractionDigits: 1,
		style: 'unit',
		unit,
	}).format(value);

describe(isAccepted, () => {
	test.each([
		{ accept: undefined, file: PDF, taken: true },
		{ accept: '', file: PHOTO, taken: true },
		{ accept: '.pdf', file: PDF, taken: true },
		{ accept: '.jpg', file: PHOTO, taken: true },
		{ accept: 'image/*', file: PHOTO, taken: true },
		{ accept: 'image/*', file: PDF, taken: false },
		{ accept: 'application/pdf, .png', file: PDF, taken: true },
		{ accept: '.png', file: PHOTO, taken: false },
		{ accept: '.pdf,', file: PDF, taken: true },
		{ accept: '.pdf,', file: UNTYPED, taken: false },
		{ accept: '.pdf,,image/*', file: UNTYPED, taken: false },
		{ accept: ' , .pdf', file: UNTYPED, taken: false },
		{ accept: ',', file: UNTYPED, taken: true },
		{ accept: ' ', file: PDF, taken: true },
	])('takes $file.name with «$accept»: $taken', ({ accept, file, taken }) => {
		expect(isAccepted(file, accept)).toBe(taken);
	});
});

describe(formatFileSize, () => {
	test.each([
		{ bytes: 0, text: written(0, 'byte') },
		{ bytes: 512, text: written(512, 'byte') },
		{ bytes: 1536, text: written(1.5, 'kilobyte') },
		{ bytes: 5 * 1024 ** 2, text: written(5, 'megabyte') },
		{ bytes: 2.25 * 1024 ** 3, text: written(2.3, 'gigabyte') },
	])('writes $bytes bytes as «$text»', ({ bytes, text }) => {
		expect(formatFileSize(bytes)).toBe(text);
	});
});

describe(isSameFile, () => {
	test('tells the same file chosen twice from another one', () => {
		const copy = new File(['%PDF'], 'licencia.pdf', {
			lastModified: PDF.lastModified,
			type: 'application/pdf',
		});

		expect(isSameFile(PDF, copy)).toBe(true);
		expect(isSameFile(PDF, PHOTO)).toBe(false);
	});
});
