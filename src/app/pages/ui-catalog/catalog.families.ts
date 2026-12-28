import { type IconName, type IconTileColor } from '#libs/ui-core';
import { type ComponentType, lazy } from 'react';

/**
 * The families of the UI catalog (`/ui/<id>`), named by what a person does with their
 * components. What each one holds is said here, so the gallery, the index and the search
 * know it without loading the examples, which come only when a family is opened.
 */
export const CATALOG_FAMILIES = [
	{
		id: 'foundations',
		description: 'The tokens every piece is drawn with, and the icons.',
		icon: 'eye',
		tile: 'graphite',
		title: 'Foundations',
		Component: lazy(async () => {
			const { FoundationsFamily } =
				await import('./families/foundations/Foundations.family.tsx');

			return { default: FoundationsFamily };
		}),
		examples: [
			'Primary',
			'Surfaces and lines',
			'Inks',
			'Status',
			'Typography',
			'Spacing',
			'Radii and shadows',
			'Motion',
			'Icons',
			'IconTile',
			'Print',
		],
	},
	{
		id: 'act',
		description: 'Buttons, menus and bars: what makes something happen.',
		icon: 'activity',
		tile: 'blue',
		title: 'Act',
		Component: lazy(async () => {
			const { ActFamily } = await import('./families/act/Act.family.tsx');

			return { default: ActFamily };
		}),
		examples: [
			'Button: variants',
			'Button: sizes and icons',
			'Button: states and links',
			'ButtonGroup and block',
			'IconButton',
			'CopyButton',
			'CountdownButton',
			'DropdownMenu',
			'DropdownMenu: show more',
			'ContextMenu',
			'ActionBar',
			'PermissionGate',
		],
	},
	{
		id: 'enter',
		description: 'Fields to type in, files to attach, a signature to draw.',
		icon: 'edit',
		tile: 'orange',
		title: 'Enter',
		Component: lazy(async () => {
			const { EnterFamily } =
				await import('./families/enter/Enter.family.tsx');

			return { default: EnterFamily };
		}),
		examples: [
			'Field and Input',
			'Label',
			'Sizes',
			'Select and Textarea',
			'Select with groups and InputAmount',
			'NumberInput',
			'PasswordInput',
			'PinInput',
			'TagsInput',
			'Domain fields: InputPhone and InputRut',
			'Groups inside a Field',
			'FileUpload',
			'FileUpload: several files',
			'SignaturePad',
		],
	},
	{
		id: 'choose',
		description: 'One option or several, from a switch to a hierarchy.',
		icon: 'check-circle',
		tile: 'green',
		title: 'Choose',
		Component: lazy(async () => {
			const { ChooseFamily } =
				await import('./families/choose/Choose.family.tsx');

			return { default: ChooseFamily };
		}),
		examples: [
			'Checkbox',
			'RadioGroup',
			'Switch',
			'SegmentedControl',
			'Slider',
			'Slider with a range',
			'Rating',
			'One-line Select',
			'SearchSelect',
			'MultiSelect',
			'Select and MultiSelect: badges and compact',
			'Combobox',
			'PeoplePicker',
			'TreeSelect',
			'Tree',
			'ColorPicker',
			'IconPicker',
		],
	},
	{
		id: 'schedule',
		icon: 'calendar',
		tile: 'red',
		title: 'Schedule',
		Component: lazy(async () => {
			const { ScheduleFamily } =
				await import('./families/schedule/Schedule.family.tsx');

			return { default: ScheduleFamily };
		}),
		description:
			'Days, hours and periods, picked or laid out on a calendar.',
		examples: [
			'Calendar',
			'Calendar: period',
			'DatePicker',
			'DatePicker in filters',
			'DateRangePicker',
			'DateRangePicker in filters',
			'PeriodFilter',
			'DateTimePicker',
			'TimePicker',
			'TimeGrid',
			'MonthPicker and YearPicker',
			'MonthCalendar and YearCalendar',
			'PeriodTimeline',
			'ResourceSchedule',
			'EventCalendar',
		],
	},
	{
		id: 'read',
		description: 'Cards, marks and texts that say what there is.',
		icon: 'document',
		tile: 'teal',
		title: 'Read',
		Component: lazy(async () => {
			const { ReadFamily } =
				await import('./families/read/Read.family.tsx');

			return { default: ReadFamily };
		}),
		examples: [
			'Badge',
			'BadgeList',
			'Chip',
			'Avatar and StatusDot',
			'Indicator',
			'Card and DataGrid',
			'TileCard',
			'KpiRow',
			'Timeline',
			'GroupHeader, FilterChips and Collapsible',
			'Accordion',
			'Spoiler',
			'Splitter',
			'Kbd',
			'Highlight and VisuallyHidden',
			'PatientBanner',
		],
	},
	{
		id: 'analyze',
		description: 'Tables, filters, sheets to edit and charts.',
		icon: 'filter',
		tile: 'purple',
		title: 'Analyze',
		Component: lazy(async () => {
			const { AnalyzeFamily } =
				await import('./families/analyze/Analyze.family.tsx');

			return { default: AnalyzeFamily };
		}),
		examples: [
			'Table',
			'FilterBar, DataTable and Pager',
			'DataTable: worklist with selection',
			'ColumnFilter and CsvExportButton',
			'FilterBar: active filters',
			'FilterPanel: filters with their actions',
			'FilterGroup: filters in groups',
			'ImportPreview',
			'EditableGrid',
			'EditableGrid with thousands of rows',
			'Legend',
			'BarChart',
			'DonutChart',
			'LineChart',
			'Sparkline',
		],
	},
	{
		id: 'navigate',
		description: 'The frame of the app and the ways around it.',
		icon: 'panel-left',
		tile: 'blue',
		title: 'Navigate',
		Component: lazy(async () => {
			const { NavigateFamily } =
				await import('./families/navigate/Navigate.family.tsx');

			return { default: NavigateFamily };
		}),
		examples: [
			'AppShell',
			'PageHeader',
			'UserMenu',
			'SettingsDialog',
			'TutorialsDialog',
			'ShortcutsDialog',
			'NavigationProgress',
			'Breadcrumb',
			'Stepper',
			'Pagination',
			'Tabs',
			'Tabs: variants',
			'SectionNav',
			'CommandPalette',
		],
	},
	{
		id: 'ask',
		description: 'Dialogs, panels and hints that come over the page.',
		icon: 'help',
		tile: 'pink',
		title: 'Ask',
		Component: lazy(async () => {
			const { AskFamily } = await import('./families/ask/Ask.family.tsx');

			return { default: AskFamily };
		}),
		examples: [
			'Dialog',
			'AlertDialog and useConfirm',
			'useDialogs: notice, choices and text',
			'useUnsavedChanges',
			'Drawer',
			'Popover',
			'Tooltip',
			'HoverCard',
		],
	},
	{
		id: 'respond',
		description: 'Messages, waits and progress: what the app answers.',
		icon: 'mail',
		tile: 'orange',
		title: 'Respond',
		Component: lazy(async () => {
			const { RespondFamily } =
				await import('./families/respond/Respond.family.tsx');

			return { default: RespondFamily };
		}),
		examples: [
			'Alert',
			'InfoNote and EmptyState',
			'toast',
			'toast: motion and drag',
			'Waiting: Spinner, Skeleton and Progress',
			'Spinner: variants',
			'Loading',
			'LoadingOverlay',
			'RingProgress',
			'AsyncSection',
			'IdleWarning',
		],
	},
	{
		id: 'compose',
		description: 'Whole forms, by sections, by steps or in a dialog.',
		icon: 'clipboard',
		tile: 'green',
		title: 'Compose',
		Component: lazy(async () => {
			const { ComposeFamily } =
				await import('./families/compose/Compose.family.tsx');

			return { default: ComposeFamily };
		}),
		examples: [
			'In a form',
			'FormDialog',
			'FormDialog with changes and data to load',
			'FormSections',
			'Repeater',
			'Wizard',
		],
	},
] as const satisfies readonly CatalogFamily[];

/** The id of a family, its place in the route. */
export type CatalogFamilyId = (typeof CATALOG_FAMILIES)[number]['id'];

/**
 * The id of an example on its page, from its title: where the index and the search lead.
 *
 * @example
 * ```ts
 * exampleId('Button: sizes and icons'); // 'button-sizes-and-icons'
 * ```
 *
 * @param title - title of the example
 *
 * @returns id of its section
 */
export const exampleId = (title: string) =>
	title
		.toLowerCase()
		.replaceAll(/[^0-9a-z]+/gu, '-')
		.replaceAll(/^-|-$/gu, '');

export interface CatalogFamily {
	id: string;
	Component: ComponentType;
	description: string;
	/** The titles of its examples, in the order of the page. */
	examples: readonly string[];
	icon: IconName;
	tile: IconTileColor;
	title: string;
}
