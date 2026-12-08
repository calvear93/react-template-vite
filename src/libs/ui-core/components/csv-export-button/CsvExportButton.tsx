import { type ReactNode, useState } from 'react';
import {
	type CsvColumn,
	type CsvOptions,
	downloadCsv,
	toCsv,
} from '../../format/csv.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Button, type ButtonProps } from '../button/Button.tsx';

/**
 * Downloads rows as a CSV file that a spreadsheet of the locale opens as columns (`toCsv`
 * + `downloadCsv`): an action for the toolbar of a DataTable. The rows are given,
 * or asked for when it is pressed (every page of a list, from the API): the
 * button is busy meanwhile, and a failure goes to `onError` (say it with a
 * toast).
 *
 * @example
 * ```tsx
 * <DataTable
 *   toolbar={
 *     <CsvExportButton
 *       filename='reports'
 *       columns={[{ header: 'Folio', value: (report) => report.folio }]}
 *       rows={() => service.allReports(filters)}
 *       onError={() => toast('Could not export', { tone: 'danger' })}
 *     />
 *   }
 *   …
 * />
 * ```
 *
 * @returns button
 */
export const CsvExportButton = <Row,>({
	children,
	columns,
	filename,
	onError,
	options,
	rows,
	size = 'sm',
	variant = 'outlined',
	...props
}: CsvExportButtonProps<Row>) => {
	const texts = useTexts().csvExportButton;
	const [isBusy, setIsBusy] = useState(false);

	const handleClick = async () => {
		setIsBusy(true);

		try {
			const list = typeof rows === 'function' ? await rows() : rows;

			downloadCsv(filename, toCsv(list, columns, options));
		} catch (error) {
			onError?.(error);
		} finally {
			setIsBusy(false);
		}
	};

	return (
		<Button
			icon='download'
			loading={isBusy}
			onClick={() => void handleClick()}
			size={size}
			variant={variant}
			{...props}
		>
			{children ?? texts.label}
		</Button>
	);
};

export interface CsvExportButtonProps<Row> extends Pick<
	ButtonProps,
	'className' | 'size' | 'variant'
> {
	/** The columns of the file, in order. */
	columns: readonly CsvColumn<Row>[];
	/** The name of the file; `.csv` is added when it lacks it. */
	filename: string;
	/** The rows, or what gives them when the button is pressed. */
	rows: readonly Row[] | (() => Promise<readonly Row[]> | readonly Row[]);
	/** The text of the button. */
	children?: ReactNode;
	/** The separator, and whether formulas are kept texts (`toCsv`). */
	options?: CsvOptions;
	/** The rows could not be had: what was thrown. */
	onError?: (error: unknown) => void;
}
