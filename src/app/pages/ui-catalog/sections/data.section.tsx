import {
	Badge,
	BarChart,
	columnValues,
	type CsvColumn,
	CsvExportButton,
	DataTable,
	type DataTableColumn,
	DonutChart,
	EmptyState,
	FileUpload,
	formatAmount,
	type ImportError,
	ImportPreview,
	Legend,
	matchesColumnFilter,
	parseCsv,
	type ParsedCsv,
	toast,
	useLocale,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../components/example/Example.tsx';
import styles from './data.section.module.css';

interface Report {
	id: number;
	amount: number;
	folio: string;
	region: string;
	state: 'Closed' | 'In review' | 'Open';
	worker: string;
}

const REPORTS: Report[] = [
	{
		id: 1,
		amount: 12_500,
		folio: 'RPT-2026-001482',
		region: 'North',
		state: 'Open',
		worker: 'Emma Johnson',
	},
	{
		id: 2,
		amount: 3800,
		folio: 'RPT-2026-001483',
		region: 'East',
		state: 'In review',
		worker: 'Liam Smith',
	},
	{
		id: 3,
		amount: 925,
		folio: 'RPT-2026-001490',
		region: 'South',
		state: 'Closed',
		worker: 'Olivia Brown',
	},
	{
		id: 4,
		amount: 6400,
		folio: 'RPT-2026-001502',
		region: 'North',
		state: 'In review',
		worker: 'Noah Davis',
	},
	{
		id: 5,
		amount: 2100,
		folio: 'RPT-2026-001511',
		region: 'West',
		state: 'Open',
		worker: 'Ava Miller',
	},
	{
		id: 6,
		amount: 17_800,
		folio: 'RPT-2026-001523',
		region: 'North',
		state: 'Closed',
		worker: 'Lucas Wilson',
	},
];

const TONES = {
	Closed: 'success',
	'In review': 'warning',
	Open: 'info',
} as const;

const CSV_COLUMNS: CsvColumn<Report>[] = [
	{ header: 'Folio', value: (report) => report.folio },
	{ header: 'Worker', value: (report) => report.worker },
	{ header: 'Region', value: (report) => report.region },
	{ header: 'Status', value: (report) => report.state },
	{ header: 'Amount', value: (report) => report.amount },
];

const SAMPLE_CSV = [
	'Email;Name;City;Team',
	'emma.johnson@company.com;Emma Johnson;Boston;Claims',
	'liam.smith@company;Liam Smith;Denver;Claims',
	'olivia.brown@company.com;Olivia Brown;Austin;Care',
	'noah.davis@company.com;;Seattle;Care',
	'ava.miller@company.com;Ava Miller;Chicago;Billing',
	'lucas.wilson@company.com;"Wilson, Lucas";Miami;Billing',
].join('\r\n');

const IMPORT_COLUMNS = ['Email', 'Name', { name: 'Phone', required: false }];

const EMAIL = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/u;

/** The rows of a file of workers that cannot be imported: a wrong email, no name. */
const validate = ({ headers, rows }: ParsedCsv): ImportError[] => {
	const email = headers.findIndex(
		(header) => header.toLowerCase() === 'email',
	);
	const name = headers.findIndex((header) => header.toLowerCase() === 'name');

	return rows.flatMap((cells, index) => {
		const line = index + 2;
		const errors: ImportError[] = [];

		if (email !== -1 && !EMAIL.test(cells[email] ?? ''))
			errors.push({
				column: 'Email',
				message: 'not a valid email',
				row: line,
			});

		if (name !== -1 && !cells[name]?.trim())
			errors.push({ column: 'Name', message: 'is empty', row: line });

		return errors;
	});
};

/** A list with a filter by the title of two of its columns, and its rows to a CSV. */
const ReportsTable = () => {
	const { currency, locale } = useLocale();
	const [states, setStates] = useState<string[]>([]);
	const [regions, setRegions] = useState<string[]>([]);
	const rows = REPORTS.filter(
		(report) =>
			matchesColumnFilter(report.state, states) &&
			matchesColumnFilter(report.region, regions),
	);
	const columns: DataTableColumn<Report>[] = [
		{ id: 'folio', header: 'Folio', cell: (report) => report.folio },
		{ id: 'worker', header: 'Worker', cell: (report) => report.worker },
		{
			id: 'region',
			header: 'Region',
			filter: {
				onChange: setRegions,
				options: columnValues(REPORTS, (report) => report.region),
				value: regions,
			},
			cell: (report) => report.region,
		},
		{
			id: 'state',
			header: 'Status',
			kind: 'state',
			filter: {
				onChange: setStates,
				options: columnValues(REPORTS, (report) => report.state),
				value: states,
			},
			cell: (report) => (
				<Badge tone={TONES[report.state]}>{report.state}</Badge>
			),
		},
		{
			id: 'amount',
			header: 'Amount',
			numeric: true,
			cell: (report) => formatAmount(report.amount, currency, locale),
		},
	];

	return (
		<DataTable
			caption='Reports'
			columns={columns}
			empty={<EmptyState compact title='No report with those filters' />}
			getRowId={(report) => report.id}
			rows={rows}
			toolbar={
				<CsvExportButton
					columns={CSV_COLUMNS}
					filename='reports'
					onError={() =>
						toast('The file could not be exported', {
							tone: 'danger',
						})
					}
					rows={rows}
				/>
			}
		/>
	);
};

/** A file of workers read in the page and shown before importing it. */
const ImportExample = () => {
	const [file, setFile] = useState(() => parseCsv(SAMPLE_CSV));

	const handleFile = async (picked: File | null) => {
		if (picked) setFile(parseCsv(await picked.text()));
	};

	return (
		<>
			<FileUpload
				accept='.csv,text/csv'
				label='Workers file'
				onFileChange={(picked) => void handleFile(picked)}
				requirements='CSV with a head, separated by semicolons or commas. Without a file an example is shown.'
			/>
			<ImportPreview
				columns={IMPORT_COLUMNS}
				errors={validate(file)}
				headers={file.headers}
				maxErrors={3}
				rows={file.rows}
				sampleSize={4}
			/>
		</>
	);
};

/** A budget split as a donut, its amounts in the currency of the app. */
const BudgetDonut = () => {
	const { currency, locale } = useLocale();

	return (
		<DonutChart
			centerLabel='of the budget'
			centerValue='68 %'
			formatValue={(value) => formatAmount(value, currency, locale)}
			items={[
				{ label: 'Spent', value: 680_000 },
				{ label: 'Committed', value: 185_000 },
				{ label: 'Available', value: 135_000 },
			]}
			label='Budget of medical services'
		/>
	);
};

/**
 * Data, tables and charts: the filter of a column, CSV out and in, the legend and the charts
 * of the kit.
 *
 * @returns section
 */
export const DataSection = () => (
	<>
		<Example
			layout='stack'
			note='A filter per column, as in a spreadsheet: the button by the title opens the search and the list of values. The filters stay mounted; only the rows change. «Export CSV» downloads what is shown, ready for a spreadsheet of the language.'
			title='ColumnFilter and CsvExportButton'
		>
			<ReportsTable />
		</Example>

		<Example
			layout='stack'
			note='Before importing a file: columns found, missing and unexpected, a sample of rows and the errors of the validation of the app, with a cap and «… and N more». parseCsv reads quotes and line breaks and finds the separator.'
			title='ImportPreview'
		>
			<ImportExample />
		</Example>

		<Example
			note='What each colour of a chart, an agenda or a map means. Without a colour, each item takes the chart palette in its place.'
			title='Legend'
		>
			<Legend
				items={[
					{
						color: 'var(--ui-color-success-strong)',
						label: 'Free',
					},
					{
						color: 'var(--ui-color-warning-strong)',
						label: 'Booked',
					},
					{
						color: 'var(--ui-color-danger-line)',
						label: 'Blocked',
						value: '3',
					},
				]}
				label='States of the agenda'
			/>
			<Legend
				items={[
					{ label: 'Accident at work', value: '62 %' },
					{ label: 'Commuting accident', value: '28 %' },
					{ label: 'Occupational disease', value: '10 %' },
				]}
				label='Kinds of claim'
				orientation='vertical'
			/>
		</Example>

		<Example
			layout='stack'
			note='Bars in SVG, without libraries: series side by side or stacked, vertical or horizontal. With the pointer, or with Tab and the arrows, each bar shows its value; a screen reader reads the table of data.'
			title='BarChart'
		>
			<div className={styles.charts}>
				<BarChart
					categories={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
					label='Reports by month'
					series={[
						{
							label: 'Received',
							values: [412, 438, 395, 461, 447, 220],
						},
						{
							label: 'Closed',
							values: [380, 401, 410, 429, 452, 198],
						},
					]}
				/>
				<BarChart
					categories={['North', 'East', 'South', 'West', 'Central']}
					height={240}
					label='Claims by region and kind'
					orientation='horizontal'
					series={[
						{
							label: 'Work',
							values: [1840, 512, 476, 298, 231],
						},
						{
							label: 'Commuting',
							values: [820, 214, 190, 121, 98],
						},
						{ label: 'Disease', values: [310, 88, 72, 64, 40] },
					]}
					showValues
					stacked
				/>
			</div>
		</Example>

		<Example
			note='The parts of a whole as a ring, the total in its centre. For a single share, RingProgress; with more than five or six parts, BarChart reads better.'
			title='DonutChart'
		>
			<DonutChart
				items={[
					{ label: 'Open', value: 128 },
					{ label: 'In review', value: 54 },
					{ label: 'Closed', value: 342 },
					{
						color: 'var(--ui-color-danger-line)',
						label: 'Overdue',
						value: 9,
					},
				]}
				label='Reports by status'
			/>
			<BudgetDonut />
		</Example>
	</>
);
