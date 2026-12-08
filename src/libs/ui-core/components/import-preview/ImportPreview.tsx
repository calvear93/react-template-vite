import { type ComponentProps } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { counted } from '../../internal/counted.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { Alert } from '../alert/Alert.tsx';
import { Badge, type BadgeProps } from '../badge/Badge.tsx';
import { Table } from '../table/Table.tsx';
import { compareColumns, type ImportColumn } from './import-preview.model.ts';
import styles from './ImportPreview.module.css';

export { compareColumns, type ImportColumn } from './import-preview.model.ts';

/** A row that cannot be imported: its line in the file, its column and why. */
export interface ImportError {
	message: string;
	/** The line in the file, counting the head as 1: as a spreadsheet numbers it. */
	row: number;
	/** The column at fault, when it is one. */
	column?: string;
}

/** A list of columns as badges, named; nothing when there are none. */
const Columns = ({
	items,
	label,
	tone,
}: {
	items: readonly string[];
	label: string;
	tone: BadgeProps['tone'];
}) =>
	items.length > 0 && (
		<div className={styles.group}>
			<p aria-hidden className={styles.heading}>
				{label}
			</p>
			<ul aria-label={label} className={styles.columns}>
				{items.map((item) => (
					<li key={item}>
						<Badge size='sm' tone={tone}>
							{item}
						</Badge>
					</li>
				))}
			</ul>
		</div>
	);

/**
 * What a file to import holds, before importing it: how many rows and columns,
 * the columns expected that were found, the ones missing (a required one said
 * so) and the ones nobody asked for, a sample of its first rows with their line
 * in the file, and the errors the app found in its rows, up to a cap and «… and N
 * more». With nothing wrong it says the file is ready. `data-state` is `ready`
 * or `invalid`, for the app to enable its «Import».
 *
 * It reads nothing and validates nothing: give it the head and the rows of a
 * file (`parseCsv`) and the errors of the app's own validation.
 *
 * @example
 * ```tsx
 * const { headers, rows } = parseCsv(await file.text());
 *
 * <ImportPreview
 *   columns={['ID', 'Name', { name: 'Phone', required: false }]}
 *   headers={headers}
 *   rows={rows}
 *   errors={validate(headers, rows)}
 * />
 * ```
 *
 * @returns import preview
 */
export const ImportPreview = ({
	className,
	columns,
	errors = [],
	headers,
	labels,
	maxErrors = 10,
	rows,
	sampleSize = 5,
	totalErrors = errors.length,
	...props
}: ImportPreviewProps) => {
	const { locale } = useLocale();
	const texts = { ...useTexts().importPreview, ...defined(labels) };
	const count = (text: readonly [string, string], value: number) =>
		counted(text, value, locale);
	const { found, missing, unexpected } = compareColumns(columns, headers);
	const sample = rows.slice(0, sampleSize);
	const shownErrors = errors.slice(0, maxErrors);
	const hidden = totalErrors - shownErrors.length;
	const isReady =
		rows.length > 0 &&
		totalErrors === 0 &&
		missing.every((column) => !column.required);

	return (
		<div
			className={cx(styles.root, className)}
			data-state={isReady ? 'ready' : 'invalid'}
			{...props}
		>
			<p className={styles.summary}>
				{`${count(texts.summaryRows, rows.length)} · ${count(texts.summaryColumns, headers.length)}`}
			</p>

			<div className={styles.groups}>
				<Columns items={found} label={texts.found} tone='success' />
				<Columns
					items={missing.map(
						(column) =>
							`${column.name} (${column.required ? texts.required : texts.optional})`,
					)}
					label={texts.missing}
					tone={
						missing.some((column) => column.required)
							? 'danger'
							: 'neutral'
					}
				/>
				<Columns
					items={unexpected}
					label={texts.unexpected}
					tone='warning'
				/>
			</div>

			{sample.length > 0 ? (
				<Table
					caption={
						sample.length === rows.length
							? count(texts.sampleAll, rows.length)
							: count(texts.samplePart, rows.length).replace(
									'{shown}',
									formatNumber(sample.length, locale),
								)
					}
					density='compact'
					headers={[texts.row, ...headers]}
					rows={sample.map((cells, index) => [index + 2, ...cells])}
				/>
			) : (
				<p className={styles.none}>{texts.noRows}</p>
			)}

			{totalErrors > 0 && (
				<Alert title={count(texts.errors, totalErrors)} tone='danger'>
					<ul className={styles.errors}>
						{shownErrors.map((error, index) => (
							<li key={index}>
								{texts.row} {formatNumber(error.row, locale)}
								{error.column && ` · ${error.column}`}:{' '}
								{error.message}
							</li>
						))}
					</ul>
					{hidden > 0 && (
						<p className={styles.more}>
							{count(texts.more, hidden)}
						</p>
					)}
				</Alert>
			)}

			{isReady && <Alert title={texts.ready} tone='success' />}
		</div>
	);
};

export interface ImportPreviewProps extends Omit<
	ComponentProps<'div'>,
	'children'
> {
	/** The columns the import expects; a text is a required one. */
	columns: readonly (ImportColumn | string)[];
	/** The titles of the file, in its order. */
	headers: readonly string[];
	/** The cells of each row of the file, in the order of `headers`. */
	rows: readonly (readonly string[])[];
	/** What the app's validation found wrong; may be fewer than `totalErrors`. */
	errors?: readonly ImportError[];
	/** The texts it shows. */
	labels?: Partial<UiTexts['importPreview']>;
	/** How many errors are listed; the rest are counted. Default 10. */
	maxErrors?: number;
	/** How many rows the sample shows. Default 5. */
	sampleSize?: number;
	/** How many errors there are, when the app listed only some. Default: `errors.length`. */
	totalErrors?: number;
}
