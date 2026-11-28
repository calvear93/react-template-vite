import { byLocale } from '../../format/locale.ts';

/**
 * Whether a file is one of those an `accept` list names (extensions and MIME types).
 *
 * @example
 * ```ts
 * isAccepted(new File([], 'Foto.JPG', { type: 'image/jpeg' }), '.pdf,image/*'); // true
 * ```
 *
 * @param file - the file chosen or dropped
 * @param accept - the `accept` of a file input; none, or one that names nothing (its empty
 *   items, as the one after a last comma, name no file), takes every file
 *
 * @returns whether the file is taken
 */
export const isAccepted = (file: File, accept = '') => {
	const items = accept
		.split(',')
		.map((item) => item.trim().toLowerCase())
		.filter(Boolean);

	if (items.length === 0) return true;

	const name = file.name.toLowerCase();

	return items.some((item) => {
		if (item.startsWith('.')) return name.endsWith(item);

		return item.endsWith('/*')
			? file.type.startsWith(item.slice(0, -1))
			: file.type === item;
	});
};

/** The units a size is written in, from the largest: how many bytes each one is. */
const UNITS = [
	{ bytes: 1024 ** 3, unit: 'gigabyte' },
	{ bytes: 1024 ** 2, unit: 'megabyte' },
	{ bytes: 1024, unit: 'kilobyte' },
	{ bytes: 1, unit: 'byte' },
].map(({ bytes, unit }) => ({
	bytes,
	format: byLocale(
		(locale) =>
			new Intl.NumberFormat(locale, {
				maximumFractionDigits: 1,
				style: 'unit',
				unit,
			}),
	),
}));

/**
 * A size of a file as a person reads it: in the largest unit it fills, with one
 * decimal at most (1024 bytes to the kilobyte, as the files of a computer count).
 *
 * @example
 * ```ts
 * formatFileSize(5 * 1024 * 1024); // '5 MB'
 * formatFileSize(1536); // '1.5 kB'; in es-CL '1,5 kB'
 * ```
 *
 * @param bytes - the size
 * @param locale - the locale (default: the current one)
 *
 * @returns the size, written
 */
export const formatFileSize = (bytes: number, locale?: string) => {
	const { bytes: unit, format } =
		UNITS.find((item) => bytes >= item.bytes) ?? UNITS.at(-1)!;

	return format(locale).format(bytes / unit);
};

/** The same file chosen twice: its name, its size and when it was changed. */
export const isSameFile = (one: File, other: File) =>
	one.name === other.name &&
	one.size === other.size &&
	one.lastModified === other.lastModified;
