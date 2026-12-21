import {
	Badge,
	BarChart,
	Button,
	ButtonGroup,
	Card,
	columnValues,
	type CsvColumn,
	CsvExportButton,
	DataTable,
	type DataTableColumn,
	type DataTableStatus,
	DatePicker,
	DonutChart,
	EmptyState,
	Field,
	FileUpload,
	FilterBar,
	FilterGroup,
	FilterPanel,
	formatAmount,
	type ImportError,
	ImportPreview,
	Input,
	Legend,
	LineChart,
	matchesColumnFilter,
	parseCsv,
	type ParsedCsv,
	Select,
	Sparkline,
	Table,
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

interface Leave {
	id: number;
	days: number;
	folio: string;
	state: 'approved' | 'pending' | 'rejected';
	worker: string;
}

const LEAVE_STATES = {
	approved: { label: 'Approved', tone: 'success' },
	pending: { label: 'Pending', tone: 'warning' },
	rejected: { label: 'Rejected', tone: 'danger' },
} as const;

const LEAVES: Leave[] = [
	{
		id: 1,
		days: 7,
		folio: 'LM-2026-0412',
		state: 'pending',
		worker: 'Anna Schmidt',
	},
	{
		id: 2,
		days: 3,
		folio: 'LM-2026-0413',
		state: 'approved',
		worker: 'John Carter',
	},
	{
		id: 3,
		days: 15,
		folio: 'LM-2026-0414',
		state: 'pending',
		worker: 'Mary Jane Wilson',
	},
	{
		id: 4,
		days: 30,
		folio: 'LM-2026-0415',
		state: 'rejected',
		worker: 'Louis Martin',
	},
	{
		id: 5,
		days: 11,
		folio: 'LM-2026-0416',
		state: 'pending',
		worker: 'Carla Fontaine',
	},
];

// outside the component: the rows are drawn again only when they change
const LEAVE_COLUMNS: DataTableColumn<Leave>[] = [
	{ id: 'folio', header: 'Folio', cell: (leave) => leave.folio },
	{ id: 'worker', header: 'Worker', cell: (leave) => leave.worker },
	{ id: 'days', header: 'Days', numeric: true, cell: (leave) => leave.days },
	{
		id: 'state',
		header: 'Status',
		kind: 'state',
		cell: (leave) => (
			<Badge tone={LEAVE_STATES[leave.state].tone}>
				{LEAVE_STATES[leave.state].label}
			</Badge>
		),
	},
];

const leaveId = (leave: Leave) => leave.id;
const leaveLabel = (leave: Leave) => `leave ${leave.folio}`;
const isPending = (leave: Leave) => leave.state === 'pending';

/** How long the demo load of the worklist takes, in ms. */
const LOAD_MS = 1200;

/** A worklist: it loads, fails with a retry, selects rows for a bulk action and hides columns. */
const WorklistExample = () => {
	const [status, setStatus] = useState<DataTableStatus>('idle');
	const [rows, setRows] = useState<Leave[]>(LEAVES);
	const [result, setResult] = useState('No action yet');

	/** A demo load: the rows after a moment, or a failure. */
	const load = (fails = false) => {
		setStatus('loading');

		return new Promise<void>((resolve) => {
			setTimeout(() => {
				if (!fails) setRows(LEAVES);

				setStatus(fails ? 'error' : 'idle');
				resolve();
			}, LOAD_MS);
		});
	};

	return (
		<>
			<ButtonGroup label='States of the worklist'>
				<Button
					onClick={() => {
						setRows([]);
						void load();
					}}
					size='sm'
					variant='outlined'
				>
					Load from scratch
				</Button>
				<Button
					onClick={() => void load()}
					size='sm'
					variant='outlined'
				>
					Reload
				</Button>
				<Button
					onClick={() => void load(true)}
					size='sm'
					variant='outlined'
				>
					Simulate an error
				</Button>
			</ButtonGroup>
			<DataTable
				bulkActions={(selected) => (
					<>
						<Button
							onClick={() =>
								setResult(`Approved: ${selected.length}`)
							}
							size='sm'
						>
							Approve
						</Button>
						<Button
							onClick={() =>
								setResult(`Rejected: ${selected.length}`)
							}
							size='sm'
							variant='outlined'
						>
							Reject
						</Button>
					</>
				)}
				caption='Sick leaves worklist'
				columnMenu
				columns={LEAVE_COLUMNS}
				empty={<EmptyState compact title='No sick leaves to review' />}
				error='The sick leaves service did not answer. Try again in a few minutes.'
				getRowId={leaveId}
				getRowLabel={leaveLabel}
				isRowSelectable={isPending}
				onRetry={() => load()}
				rows={rows}
				selectable
				status={status}
			/>
			<p>{result}</p>
		</>
	);
};

/** A FilterBar that counts its active filters: narrow, it folds behind «Filters (n)». */
const CountedFiltersExample = () => {
	const [filters, setFilters] = useState({ q: '', state: '' });

	return (
		<Card>
			<FilterBar
				activeCount={
					Number(filters.q !== '') + Number(filters.state !== '')
				}
				aria-label='Filters of the sick leaves'
				onSubmit={(data) =>
					setFilters({
						q: String(data.get('q') ?? ''),
						state: String(data.get('state') ?? ''),
					})
				}
			>
				<Field label='Worker'>
					<Input name='q' placeholder='Name or ID' type='search' />
				</Field>
				<Field label='Status'>
					<Select
						name='state'
						options={Object.entries(LEAVE_STATES).map(
							([value, { label }]) => ({ label, value }),
						)}
						placeholder='All'
					/>
				</Field>
				<Button size='sm' type='submit'>
					Search
				</Button>
				<Button size='sm' type='reset' variant='ghost'>
					Clear
				</Button>
			</FilterBar>
		</Card>
	);
};

/** A FilterPanel: the filters in their card, «Clear filters» at the right of their last row. */
const FilterPanelExample = () => {
	const [filters, setFilters] = useState({ q: '', state: 'Open' });

	return (
		<FilterPanel
			activeCount={
				Number(filters.q !== '') + Number(filters.state !== 'Open')
			}
			aria-label='Filters of the reports'
			autoSubmit
			footer={`${filters.state || 'All'} · ${filters.q || 'no search'}`}
			onClear={(form) => form.reset()}
			onSubmit={(data) =>
				setFilters({
					q: String(data.get('q') ?? ''),
					state: String(data.get('state') ?? ''),
				})
			}
		>
			<Field label='Worker'>
				<Input name='q' placeholder='Name or ID' type='search' />
			</Field>
			<Field label='Status'>
				<Select
					defaultValue='Open'
					name='state'
					options={['Open', 'In review', 'Closed'].map((label) => ({
						label,
						value: label,
					}))}
					placeholder='All'
				/>
			</Field>
		</FilterPanel>
	);
};

const asOptions = (labels: string[]) =>
	labels.map((label) => ({ label, value: label }));

/** A FilterPanel with its filters in groups; the search alone in a ghost one. */
const FilterGroupsExample = ({ variant }: { variant: 'box' | 'plain' }) => (
	<FilterPanel
		activeCount={1}
		aria-label={`Filters in groups (${variant})`}
		autoSubmit
		groupVariant={variant}
		onClear={(form) => form.reset()}
		onSubmit={() => undefined}
	>
		<FilterGroup title='Day and place'>
			<Field label='Date'>
				<DatePicker defaultValue='2026-12-21' name='date' />
			</Field>
			<Field label='Unit'>
				<Select
					name='unit'
					options={asOptions(['Central Pharmacy', 'Emergency room'])}
					truncate
				/>
			</Field>
			<Field label='Origin'>
				<Select
					name='origin'
					options={asOptions(['All', 'Floor 3', 'Floor 4'])}
					truncate
				/>
			</Field>
		</FilterGroup>
		<FilterGroup title='Patients'>
			<Field label='Status'>
				<Select
					name='state'
					options={asOptions(['All', 'Pending'])}
					truncate
				/>
			</Field>
			<Field label='Priority'>
				<Select
					name='priority'
					options={asOptions(['All', 'Urgent'])}
					truncate
				/>
			</Field>
		</FilterGroup>
		<FilterGroup>
			<Field label='Search'>
				<Input name='q' type='search' />
			</Field>
			<Field label='Episode'>
				<Input name='episode' />
			</Field>
		</FilterGroup>
	</FilterPanel>
);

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
				onValueChange: setRegions,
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
				onValueChange: setStates,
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
				onValueChange={(picked) => void handleFile(picked)}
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

		<Example
			layout='stack'
			note='A worklist: the table says it is loading (skeleton rows the first time; after that it keeps its rows, out of reach) or that it failed, with «Retry». The rows are selected for a bulk action (Shift + click takes a range) and «Columns» hides columns or tightens the table.'
			title='DataTable: worklist with selection'
		>
			<WorklistExample />
		</Example>

		<Example
			layout='stack'
			note='The filters of a list count how many are active. On a narrow screen they fold behind «Filters (n)», which opens them in a side panel with «Clear» and «Apply».'
			title='FilterBar: active filters'
		>
			<CountedFiltersExample />
		</Example>

		<Example
			layout='stack'
			note='The filters in their own card. «Clear filters» (the eraser) takes them all back to where they start and is disabled while none is active; a note sits before it. Both take the rest of the last row of fields, or a row of their own when they do not fit there. It can be an icon, an icon and its text, or its text, and add «Apply filters» when the filters do not apply by themselves.'
			title='FilterPanel: filters with their actions'
		>
			<FilterPanelExample />
		</Example>

		<Example
			layout='stack'
			note='The filters that go together, under a small title. It is optional, and the bar draws them plain or in boxes. A group without a title is a ghost: it is not seen, and keeps its fields in line with those of the other groups.'
			title='FilterGroup: filters in groups'
		>
			<FilterGroupsExample variant='plain' />
			<FilterGroupsExample variant='box' />
		</Example>

		<Example
			layout='stack'
			note='Trends in SVG, without libraries: each series is told apart by its marker and its stroke besides the colour; a missing value (null) breaks the line. With the pointer, or with Tab and the arrows, each point shows its value; a screen reader reads the table of data.'
			title='LineChart'
		>
			<div className={styles.charts}>
				<LineChart
					area
					categories={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
					label='Sick leaves by month'
					series={[
						{
							label: 'Issued',
							values: [1240, 1315, 1198, 1402, 1377, 1290],
						},
						{
							label: 'Rejected',
							values: [96, 104, 88, null, 131, 117],
						},
					]}
				/>
				<LineChart
					categories={[
						'Nov 03',
						'Nov 10',
						'Nov 17',
						'Nov 24',
						'Dec 01',
						'Dec 08',
					]}
					fit
					formatValue={(value) => `${value} mmHg`}
					height={240}
					label='Blood pressure'
					reference={{ from: 90, label: 'Normal systolic', to: 120 }}
					series={[
						{
							label: 'Systolic',
							values: [128, 142, 136, null, 124, 118],
						},
						{
							label: 'Diastolic',
							values: [82, 91, 88, null, 79, 76],
						},
					]}
				/>
			</div>
		</Example>

		<Example
			layout='stack'
			note='A trend at a glance in a cell or beside a figure: without axes, it takes the colour of the text or a tone. A screen reader hears the first and the last value, the lowest and the highest.'
			title='Sparkline'
		>
			<Table
				caption='Sick leaves of the last six months by site'
				headers={['Site', 'Sick leaves', 'Rejections']}
				rows={[
					[
						'Central Hospital',
						<Sparkline
							dot
							key='issued'
							label='Sick leaves, Central Hospital'
							values={[1240, 1315, 1198, 1402, 1377, 1290]}
						/>,
						<Sparkline
							dot
							key='rejected'
							label='Rejections, Central Hospital'
							tone='danger'
							values={[96, 104, 88, null, 131, 117]}
						/>,
					],
					[
						'North Clinic',
						<Sparkline
							dot
							key='issued'
							label='Sick leaves, North Clinic'
							values={[310, 298, 325, 341, 337, 362]}
						/>,
						<Sparkline
							dot
							key='rejected'
							label='Rejections, North Clinic'
							tone='success'
							values={[31, 28, 24, 22, 19, 15]}
						/>,
					],
				]}
			/>
		</Example>
	</>
);
