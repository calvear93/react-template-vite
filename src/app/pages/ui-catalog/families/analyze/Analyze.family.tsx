import {
	BarChartExample,
	DonutChartExample,
	LegendExample,
	LineChartExample,
	SparklineExample,
} from './charts.examples.tsx';
import {
	ActiveFiltersExample,
	ColumnFilterExample,
	FilterGroupsDemoExample,
	FilterPanelDemoExample,
	ImportPreviewExample,
	SelectionExample,
} from './data.examples.tsx';
import { EditableGridExample, LargeGridExample } from './grid.examples.tsx';
import { ReportListExample, TableExample } from './tables.examples.tsx';

/**
 * Tables, filters, sheets to edit and charts.
 *
 * @returns examples of the family
 */
export const AnalyzeFamily = () => (
	<>
		<TableExample />
		<ReportListExample />
		<SelectionExample />
		<ColumnFilterExample />
		<ActiveFiltersExample />
		<FilterPanelDemoExample />
		<FilterGroupsDemoExample />
		<ImportPreviewExample />
		<EditableGridExample />
		<LargeGridExample />
		<LegendExample />
		<BarChartExample />
		<DonutChartExample />
		<LineChartExample />
		<SparklineExample />
	</>
);
