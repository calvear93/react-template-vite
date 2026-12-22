import {
	BarChart,
	DonutChart,
	formatAmount,
	Legend,
	LineChart,
	Sparkline,
	Table,
	useLocale,
} from '#libs/ui-core';
import { Example } from '../../components/example/Example.tsx';
import styles from './charts.examples.module.css';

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

export const LegendExample = () => (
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
);

export const BarChartExample = () => (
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
);

export const DonutChartExample = () => (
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
);

export const LineChartExample = () => (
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
);

export const SparklineExample = () => (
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
);
