/**
 * The texts of the kit in English, by component: the language of an app that sets none, and
 * the shape every other language follows. A text with a blank is a function of what fills it,
 * or a template with its name in braces (`{date}`) that the component fills.
 */

/**
 * A text that changes with a count: the one for one, and the one for every other number
 * (none, several). `{count}` is where the component writes the number.
 */
export type CountedText = readonly [one: string, other: string];

export const UI_TEXTS_EN = {
	dataGrid: {
		/** What an empty value shows. */
		empty: '—',
		no: 'No',
		yes: 'Yes',
	},
	editableGrid: {
		add: ['Add {count} row', 'Add {count} rows'] as CountedText,
		clearCells: ['Clear cell', 'Clear {count} cells'] as CountedText,
		clearRows: ['Clear row', 'Clear {count} rows'] as CountedText,
		copied: 'Copied',
		copy: 'Copy',
		copyFailed: 'The browser did not allow copying: use Ctrl+C.',
		copyRows: ['Copy row', 'Copy {count} rows'] as CountedText,
		cut: 'Cut',
		deleteKey: 'Del',
		duplicate: ['Duplicate row', 'Duplicate {count} rows'] as CountedText,
		empty: 'Clear',
		emptyOption: '—',
		emptyTitle: 'Clear the grid',
		failed: 'The lookup failed',
		fillDown: 'Fill down',
		fillHandle: 'Drag to fill; double click: down',
		missing: 'Not found',
		noSuggestions: 'No suggestions',
		paste: 'Paste',
		redo: 'Redo',
		remove: 'Remove',
		removeRows: ['Remove row', 'Remove {count} rows'] as CountedText,
		rowError: 'Row with an error',
		searching: 'Searching…',
		suggestionsList: 'Suggestions',
		undo: 'Undo',
		count: [
			'{count} row with data of {total}',
			'{count} rows with data of {total}',
		] as CountedText,
		emptyMessage: [
			'The row with data will be removed.',
			'The {count} rows with data will be removed.',
		] as CountedText,
		errors: [
			'{count} row with an error',
			'{count} rows with an error',
		] as CountedText,
		insertAbove: [
			'Insert row above',
			'Insert {count} rows above',
		] as CountedText,
		insertBelow: [
			'Insert row below',
			'Insert {count} rows below',
		] as CountedText,
		pasteDenied:
			'The browser did not allow pasting from the menu: use Ctrl+V.',
		removeRowsMessage: [
			'{count} row with data will be removed.',
			'{count} rows with data will be removed.',
		] as CountedText,
		removeRowsTitle: [
			'Remove {count} row',
			'Remove {count} rows',
		] as CountedText,
		suggestions: [
			'{count} suggestion',
			'{count} suggestions',
		] as CountedText,
		cell: (title: string, row: string) => `${title}, row ${row}`,
		menu: (row: string) => `Actions of row ${row}`,
		notAllowed: (value: string) => `${value} (not available)`,
		notAllowedTitle: (value: string) => `${value} is not available`,
		removeRow: (row: string) => `Remove row ${row}`,
		menuRows: (first: string, last: string) =>
			`Actions of rows ${first} to ${last}`,
	},
	timeGrid: {
		/** Said when the agenda has no time at all. */
		empty: 'No times available',
		/** Added to the name of a time that cannot be chosen. */
		taken: 'taken',
	},
	actionBar: {
		label: 'Actions',
	},
	alert: {
		close: 'Close message',
		errorTitle: 'The action could not be completed',
		support: 'Support code',
	},
	alertDialog: {
		cancel: 'Cancel',
		close: 'Got it',
		confirm: 'Confirm',
		requireText: (text: string) => `Type “${text}” to confirm`,
	},
	amountMessages: {
		max: (limit: string) => `The maximum amount is ${limit}`,
		min: (limit: string) => `The minimum amount is ${limit}`,
	},
	appShell: {
		closeMenu: 'Close the menu',
		fold: 'Collapse the menu',
		home: 'Home',
		menu: 'Menu',
		navigation: 'Main menu',
		search: 'Search',
		sidebar: 'Sidebar',
		skip: 'Skip to content',
		unfold: 'Expand the menu',
	},
	asyncSection: {
		/** The title of the empty state when no `empty` is given. */
		empty: 'No records',
		/** The title of the error when the error thrown has none. */
		error: 'The data could not be loaded',
		loading: 'Loading',
		retry: 'Retry',
	},
	barChart: {
		/** The title of the column of categories in the table of its data. */
		category: 'Category',
		legend: 'Legend',
		/** The title of the column of totals of a stacked chart. */
		total: 'Total',
	},
	breadcrumb: {
		label: 'Breadcrumb',
	},
	calendar: {
		month: 'Month',
		next: 'Next month',
		previous: 'Previous month',
		rangeEnd: 'end of the period',
		rangeStart: 'start of the period',
		year: 'Year',
	},
	chip: {
		/** The name of the remove button, from the text of the chip ('' when it is not a text). */
		remove: (text: string) => (text ? `Remove ${text}` : 'Remove'),
	},
	choiceDialog: {
		cancel: 'Cancel',
	},
	colorPicker: {
		invalid: 'Six digits, as #3b82f6.',
		area: 'Saturation and brightness',
		code: 'Color code',
		eyeDropper: 'Take a color from the screen',
		hue: 'Hue',
		recent: 'Used last',
		swatches: 'Palette',
		/** Where the color is in the area, both already written. */
		point: (saturation: string, brightness: string) =>
			`saturation ${saturation}, brightness ${brightness}`,
	},
	columnFilter: {
		apply: 'Apply',
		clear: 'Clear',
		/** The name of the empty value: the rows without one. */
		empty: '(Empty)',
		/** Before the name of the column, in the name of the button and of its panel. */
		filter: 'Filter',
		noMatches: 'No matches',
		search: 'Search',
		selectAll: 'Select all',
		/** What the count on the button means. */
		selected: [
			'{count} value chosen',
			'{count} values chosen',
		] as CountedText,
	},
	combobox: {
		/** The name of the button that empties a `clearable` box. */
		clear: 'Clear',
		empty: 'No results',
		error: 'The search failed. Try again.',
		list: 'Results',
		searching: 'Searching…',
		unpicked: 'Choose an option from the list',
	},
	commandPalette: {
		close: 'close',
		move: 'move',
		placeholder: 'Search for a page or an action…',
		results: 'Results',
		run: 'open',
		search: 'Search',
		/** The name of the dialog. */
		title: 'Search or go to…',
		/** Said when nothing matches what was typed. */
		empty: (query: string) => `No results for “${query}”`,
	},
	copyButton: {
		copied: 'Copied',
		copy: 'Copy',
		failed: 'Could not copy',
	},
	countdownButton: {
		/** What is announced at the end when the button's text is not a plain text. */
		ready: 'Available now',
		/** The text of the button while it waits. */
		waiting: (time: string) => `Available in ${time}`,
	},
	csvExportButton: {
		label: 'Export CSV',
	},
	dataTable: {
		/** What the icon of a row that needs work reads as, before its first cell. */
		attention: 'Needs attention',
		clearSelection: 'Clear selection',
		/** The button of the column menu, and the title of its list of columns. */
		columns: 'Columns',
		comfortable: 'Comfortable',
		compact: 'Compact',
		density: 'Density',
		/** The title of the error. */
		error: 'The data could not be loaded',
		/** What introduces the filters in the card view when no column sorts. */
		filterBy: 'Filter by',
		loading: 'Loading',
		retry: 'Retry',
		selectAll: 'Select all',
		/** How many rows are selected: the bar says it, and it is announced. */
		selected: ['{count} selected', '{count} selected'] as CountedText,
		/** What introduces the sortable headers in the card view, and their tooltip. */
		sortBy: 'Sort by',
		/** The name of the checkbox of a row, from what the row is. */
		selectRow: (label: string) => `Select ${label}`,
	},
	dateMessages: {
		invalid: 'Not a valid date: use {format}, for example {example}',
		max: 'The date cannot be after {date}',
		min: 'The date cannot be before {date}',
		required: 'Type the date ({format}) or pick it in the calendar',
	},
	datePicker: {
		clear: 'Clear',
		day: 'dd',
		dialog: 'Choose a date',
		format: 'Format: {format}, for example {example}',
		month: 'mm',
		open: 'Open the calendar',
		today: 'Today',
		year: 'yyyy',
	},
	dateRangeMessages: {
		invalid: 'Not a valid period: use {format}, for example {example}',
		incomplete: 'The end date is missing: use {format}',
		max: 'The period cannot end after {date}',
		min: 'The period cannot start before {date}',
		order: 'The end date cannot be before the start date',
		required: 'Type the period ({format}) or pick it in the calendar',
	},
	dateRangePicker: {
		clear: 'Clear',
		/** The letters of the day in the shape of the field. */
		day: 'dd',
		dialog: 'Choose a period',
		format: 'Format: start and end dates, {format}, for example {example}',
		/** The letters of the month in the shape of the field. */
		month: 'mm',
		open: 'Open the calendar',
		presets: 'Frequent periods',
		/** The letters of the year in the shape of the field. */
		year: 'yyyy',
	},
	dateRangePresets: {
		last7: 'Last 7 days',
		last30: 'Last 30 days',
		lastMonth: 'Last month',
		thisMonth: 'This month',
	},
	dateTimeMessages: {
		invalid:
			'Not a valid date and time: use {format}, for example {example}',
		max: 'The date and time cannot be after {date}',
		min: 'The date and time cannot be before {date}',
		incomplete:
			'The time is missing: type {format} or pick it in the panel',
		required:
			'Type the date and the time ({format}) or pick them in the panel',
	},
	dateTimePicker: {
		clear: 'Clear',
		/** The letters of the time in the shape of the field. */
		clock: 'hh:mm',
		/** The letters of the day in the shape of the field. */
		day: 'dd',
		dialog: 'Choose a date and a time',
		format: 'Format: {format} in 24 hours, for example {example}',
		hours: 'Hours',
		minutes: 'Minutes',
		/** The letters of the month in the shape of the field. */
		month: 'mm',
		now: 'Now',
		open: 'Open the calendar and the time',
		time: 'Time',
		times: 'Times',
		/** The letters of the year in the shape of the field. */
		year: 'yyyy',
	},
	dialog: {
		cancel: 'Cancel',
		close: 'Close',
		submit: 'Save',
	},
	donutChart: {
		/** The title of the column of categories in the table of its data. */
		category: 'Category',
		/** The centre when nothing adds up over zero. */
		empty: 'No data',
		legend: 'Legend',
		/** The title of the column of shares in the table of its data. */
		share: 'Share',
		/** Under the figure of the centre, by default the total. */
		total: 'Total',
		/** The title of the column of values in the table of its data. */
		value: 'Value',
	},
	drawer: {
		close: 'Close the panel',
	},
	eventCalendar: {
		/** Said of an event that takes its day whole, and the head of their row in a week. */
		allDay: 'all day',
		/** How many events a day has, said after its date. */
		count: ['{count} event', '{count} events'] as CountedText,
		/** Said after the date of a day with no events. */
		countNone: 'no events',
		/** The button that asks for a new event in the day shown under a month. */
		create: 'New event',
		month: 'Month',
		nextMonth: 'Next month',
		nextWeek: 'Next week',
		/** Said of a day with no events, in its list. */
		noEvents: 'No events',
		previousMonth: 'Previous month',
		previousWeek: 'Previous week',
		today: 'Today',
		/** The name of the month / week switch. */
		view: 'View',
		week: 'Week',
		/** The name of what asks for a new event: in a day, or at an hour of one. */
		createOn: (when: string) => `New event, ${when}`,
		/** The name of a day: its date and its events. */
		day: (date: string, count: string) => `${date}, ${count}`,
		/** The name of the list of the events of a day. */
		dayEvents: (date: string) => `Events of ${date}`,
		/** The name of an event: its title and when it is. */
		event: (title: string, when: string) => `${title}, ${when}`,
		/** The events of a day that do not fit in its cell. */
		more: (count: number) => `+${count} more`,
		/** The name of that button and of the panel it opens. */
		moreOn: (count: number, date: string) => `${count} more, ${date}`,
		/** An event of several days: its first and its last. */
		range: (from: string, to: string) => `${from} – ${to}`,
		/** When a timed event happens. */
		time: (start: string, end: string) => `${start} – ${end}`,
		/** The week shown, by its first and its last day. */
		weekOf: (from: string, to: string) => `Week of ${from} to ${to}`,
	},
	fileMessages: {
		required: 'Choose a file',
		single: 'Drop a single file',
		/** `{size}` stands for `maxSize`, written («5 MB»). */
		size: 'The file weighs more than {size}',
		type: 'The file must be {accept}',
	},
	fileUpload: {
		change: 'Change the file',
		choose: 'Choose a file',
		remove: 'Remove the file',
		/** The name of the bar of its `progress`. */
		uploading: 'Uploading file',
	},
	fileUploadMultiple: {
		add: 'Add files',
		choose: 'Choose files',
		list: 'Files chosen',
		remove: (name: string) => `Remove ${name}`,
		/** The name of the bar of a file whose upload `getProgress` tells of. */
		uploading: (name: string) => `Uploading ${name}`,
	},
	fileUploadMultipleMessages: {
		required: 'Choose at least one file',
		/** Over `maxFiles`: `{count}` is the limit. */
		count: [
			'You can attach up to {count} file',
			'You can attach up to {count} files',
		] as CountedText,
		type: (name: string, accept: string) => `“${name}” must be ${accept}`,
		size: (name: string, size: string) =>
			`“${name}” weighs more than ${size}`,
	},
	filterBar: {
		apply: 'Apply',
		clear: 'Clear',
		/** The title of the drawer that holds the fields. */
		title: 'Filters',
		/** What the button says of the active filters, for assistive technology. */
		active: [
			'{count} active filter',
			'{count} active filters',
		] as CountedText,
		/** The button that opens the fields: it counts the active filters (`written`, as the locale writes the count). */
		open: (count: number, written: string) =>
			count > 0 ? `Filters (${written})` : 'Filters',
	},
	filterChips: {
		all: 'All',
	},
	filterPanel: {
		/** The button that applies every filter. */
		applyAll: 'Apply filters',
		/** The button that takes every filter back to none. */
		clearAll: 'Clear filters',
	},
	formDialog: {
		discard: 'Discard changes',
		discardMessage: 'What you typed in this form will not be saved.',
		discardTitle: 'Discard the changes?',
		keepEditing: 'Keep editing',
	},
	iconPicker: {
		all: 'All',
		category: 'Category',
		empty: 'No icon matches',
		icons: 'Icons',
		search: 'Search icon',
		categories: {
			communication: 'Communication',
			data: 'Data and systems',
			health: 'Health',
			office: 'Office',
			other: 'Other',
			people: 'People',
		},
	},
	idleWarning: {
		signOut: 'Sign out',
		stay: 'Stay signed in',
		title: 'Your session is about to expire',
		/** What will happen, with the time left (`m:ss`). */
		message: (time: string) =>
			`For your security, the session will close for inactivity in ${time}.`,
	},
	importPreview: {
		/** The title of the list of errors. */
		errors: ['{count} error', '{count} errors'] as CountedText,
		found: 'Columns found',
		missing: 'Missing columns',
		/** The line of the errors left out of the list. */
		more: ['… and {count} more', '… and {count} more'] as CountedText,
		noRows: 'The file has no rows',
		optional: 'optional',
		ready: 'The file is ready to import',
		required: 'required',
		/** The title of the column that says the line of each row in the file. */
		row: 'Row',
		/** The caption of a sample that is the whole file. */
		sampleAll: ['The {count} row', 'The {count} rows'] as CountedText,
		/** The size of the file: its rows, then its columns. */
		summaryColumns: ['{count} column', '{count} columns'] as CountedText,
		summaryRows: ['{count} row', '{count} rows'] as CountedText,
		unexpected: 'Unexpected columns',
		/** The caption of a sample of the first rows: `{shown}` of how many. */
		samplePart: [
			'First {shown} of {count} row',
			'First {shown} of {count} rows',
		] as CountedText,
	},
	input: {
		/** The name of the button that empties a `clearable` input. */
		clear: 'Clear',
	},
	kbd: {
		/** The name of ⌘, read instead of the sign. */
		command: 'Command',
		control: 'Ctrl',
	},
	kpiRow: {
		link: 'View details',
	},
	label: {
		optional: '(optional)',
	},
	lineChart: {
		/** The title of the column of categories in the table of its data. */
		category: 'Category',
		legend: 'Legend',
		/** A value that is missing, in the table of its data. */
		missing: 'No data',
		/** The name of a reference given without one. */
		reference: 'Reference',
		/** The limits of a reference range, as its key writes them. */
		range: (from: string, to: string) => `${from} to ${to}`,
	},
	loading: {
		label: 'Loading',
		messages: [
			'One more moment, still loading',
			'This is taking longer than usual, but it is still going',
			'Thank you for your patience. The connection may be slow',
		] as readonly string[],
	},
	monthCalendar: {
		next: 'Next year',
		previous: 'Previous year',
	},
	monthMessages: {
		invalid: 'Not a valid month: use {format}, for example {example}',
		max: 'The month cannot be after {month}',
		min: 'The month cannot be before {month}',
		required: 'Type the month ({format}) or pick it in the list',
	},
	monthPicker: {
		clear: 'Clear',
		dialog: 'Choose a month',
		format: 'Format: {format}, for example {example}',
		/** The letters of the month in the shape of the field. */
		month: 'mm',
		open: 'Open the list of months',
		thisMonth: 'This month',
		/** The letters of the year in the shape of the field. */
		year: 'yyyy',
	},
	multiSelect: {
		clear: 'Clear',
		empty: 'No results',
		list: 'Options',
		placeholder: 'Select…',
		search: 'Search',
		selected: (count: number, formatted: string) => `${formatted} selected`,
	},
	navigationProgress: {
		label: 'Loading page',
	},
	numberInput: {
		decrement: 'Decrease',
		increment: 'Increase',
	},
	numberMessages: {
		invalid: 'Type a number',
		max: (limit: string) => `The maximum is ${limit}`,
		min: (limit: string) => `The minimum is ${limit}`,
	},
	onDemand: {
		failed: 'This part of the application could not be loaded',
		failedHint:
			'Check your connection and try again; if it persists, reload the page.',
	},
	pager: {
		go: 'Go',
		jump: 'Go to page',
		noun: ['result', 'results'] as readonly [one: string, other: string],
		sizes: 'Rows per page',
		outOfRange: (pages: string) => `Between 1 and ${pages}`,
		pageOf: (page: string, pages: string) => `page ${page} of ${pages}`,
		range: (from: string, to: string, counted: string) =>
			`Showing ${from}–${to} of ${counted}`,
	},
	pagination: {
		first: 'First page',
		last: 'Last page',
		navigation: 'Pagination',
		next: 'Next page',
		previous: 'Previous page',
		page: (page: number) => `Page ${page}`,
		position: (page: number, pages: number) => `Page ${page} of ${pages}`,
	},
	passwordInput: {
		capsLock: 'Caps Lock is on',
		hide: 'Hide password',
		show: 'Show password',
	},
	patientBanner: {
		age: 'Age',
		alerts: 'Alerts',
		copyDocument: 'Copy ID',
		document: 'ID',
		episode: 'Episode',
		flags: 'Clinical alerts',
		insurance: 'Coverage',
		/** The age of a baby, under a year. */
		months: ['{count} month', '{count} months'] as CountedText,
		/** What follows the count of the flags that do not fit («+2 more alerts»). */
		moreFlags: ['more alert', 'more alerts'] as CountedText,
		region: 'Patient',
		severityHigh: 'High severity',
		severityLow: 'Low severity',
		severityModerate: 'Moderate severity',
		sex: 'Sex',
		years: ['{count} year', '{count} years'] as CountedText,
	},
	periodTimeline: {
		days: ['{count} day', '{count} days'] as CountedText,
		today: 'Today',
		/** A closed period: its first and its last day. */
		range: (start: string, end: string) => `From ${start} to ${end}`,
		/** An open period: its first day, and that it goes on. */
		since: (start: string) => `Since ${start}, ongoing`,
	},
	pinInput: {
		digit: (index: number, total: number) => `Digit ${index} of ${total}`,
		character: (index: number, total: number) =>
			`Character ${index} of ${total}`,
	},
	pinMessages: {
		required: 'Type the code',
		incomplete: (length: number) =>
			`Type the ${length} characters of the code`,
	},
	promptDialog: {
		cancel: 'Cancel',
		confirm: 'OK',
		required: 'Type a text to continue',
	},
	rating: {
		empty: 'No rating',
		value: (value: string, max: number) => `${value} of ${max}`,
	},
	repeater: {
		add: 'Add',
		cancel: 'Cancel',
		/** The answer that removes, when a removal asks first. */
		confirm: 'Remove',
		/** The title of the empty state when no `empty` is given. */
		empty: 'No items',
		confirmTitle: (label: string) => `Remove ${label}?`,
		/** The name of each row, from 1: «Contact 2». */
		item: (position: number) => `Item ${position}`,
		/** Why `add` does nothing, once there are `max` items. */
		max: (max: number) => `Maximum ${max}`,
		moveDown: (label: string) => `Move down ${label}`,
		moveUp: (label: string) => `Move up ${label}`,
		remove: (label: string) => `Remove ${label}`,
		/** What is said once a row moved: its name before the move, its new place. */
		moved: (label: string, position: number, total: number) =>
			`${label} moved to place ${position} of ${total}`,
	},
	resourceSchedule: {
		/** The name of the legend of the categories. */
		legend: 'Categories',
		/** The name of a column: its resource and its day. */
		column: (resource: string, day: string) => `${resource}, ${day}`,
		/** When a block happens. */
		time: (start: string, end: string) => `${start} – ${end}`,
	},
	rutMessages: {
		invalid: 'Not a valid RUT',
		incomplete: 'Type the whole RUT, with its check digit',
		text: 'Not a valid RUT',
	},
	searchSelect: {
		clear: 'Clear the selection',
		empty: 'No results',
		list: 'Options',
		placeholder: 'Select…',
		search: 'Search',
	},
	sectionNav: {
		complete: 'Complete',
		disabled: 'Not available',
		error: 'With errors',
		incomplete: 'Incomplete',
		label: 'Sections',
		optional: 'Optional',
		/** How much is missing in a section. */
		missing: [
			'{count} field missing',
			'{count} fields missing',
		] as CountedText,
		/** How many of the sections that ask for something are complete. */
		summary: [
			'{complete} of {count} complete',
			'{complete} of {count} complete',
		] as CountedText,
	},
	settings: {
		about: 'About',
		aboutHint: 'What application this is and which version you are using.',
		accent: 'Accent color',
		accentDefault: 'Blue',
		accentGraphite: 'Graphite',
		accentGreen: 'Green',
		accentHint: 'The color of buttons, links and what is chosen.',
		accentOrange: 'Orange',
		accentPink: 'Pink',
		accentPurple: 'Purple',
		accessibility: 'Accessibility',
		animations: 'Animations',
		appearance: 'Appearance',
		appearanceHint: 'How the application looks in this browser.',
		application: 'Application',
		auto: 'Automatic',
		autoHint: 'Follows the system',
		browser: 'Browser',
		close: 'Close the settings',
		contrast: 'Contrast',
		contrastMore: 'High',
		contrastNormal: 'Normal',
		copyAbout: 'Copy information',
		dark: 'Dark',
		density: 'Density',
		densityCompact: 'Compact',
		done: 'Done',
		environment: 'Environment',
		language: 'Language',
		languageHint: 'The language of the texts, the dates and the numbers.',
		large: 'Large',
		light: 'Light',
		motion: 'Motion',
		motionFull: 'Full',
		motionReduce: 'Reduced',
		normal: 'Normal',
		page: 'Page',
		published: 'Published',
		pureBlack: 'Pure black',
		reading: 'Reading',
		reduceTransparency: 'Reduce transparency',
		screen: 'Screen',
		sections: 'Sections of the settings',
		systemContrast: 'Your system asks for more contrast.',
		systemMotion: 'Your system asks for less motion.',
		text: 'Text',
		textSize: 'Text size',
		textSizeHint: 'Large makes the text of the whole application bigger.',
		theme: 'Theme',
		title: 'Settings',
		underlineLinks: 'Underline links',
		underlineLinksHint: 'Links are told apart by more than their color.',
		version: 'Version',
		accessibilityHint:
			'Settings to read and use the application more comfortably.',
		animationsHint:
			'Reduced: nothing slides or fades in; what is loading still shows.',
		contrastHint:
			'High: darker text, stronger borders and a more visible keyboard focus.',
		densityHint:
			'Compact: smaller margins, paddings and controls, so more fits on the screen; the text keeps its size. On touch screens it stays normal.',
		/** The environments, as people name them; one that is not here shows as it is. */
		environments: {
			dev: 'Development',
			local: 'Local',
			prod: 'Production',
			qa: 'Testing (QA)',
			release: 'Production',
		},
		pureBlackHint:
			'In the dark theme, a truly black background: for OLED screens.',
		reduceTransparencyHint:
			'Bars, menus and dialogs are opaque: nothing is blurred behind them.',
	},
	shortcuts: {
		done: 'Got it',
		general: 'General',
		/** The shortcut of the window itself. */
		list: 'Show this list',
		menu: 'Menu',
		title: 'Keyboard shortcuts',
	},
	signaturePad: {
		clear: 'Clear',
		draw: 'Draw',
		/** What the pad holds, said by its image. */
		empty: 'No signature',
		/** Where to sign, under the pad. */
		hint: 'Sign with the mouse, the pen or the finger inside the box.',
		mode: 'How to sign',
		/** The name of the signature when there is no Field around it. */
		signature: 'Signature',
		signed: 'Signed',
		type: 'Type',
		typed: 'Type your name as the signature',
		undo: 'Undo',
	},
	slider: {
		/** The name of the thumb of the higher end of a range. */
		end: 'To',
		/** The name of the thumb of the lower end of a range. */
		start: 'From',
		/** Both ends written, as `showValue` shows them. */
		range: (start: string, end: string) => `${start} – ${end}`,
	},
	sparkline: {
		/** What it says after its label when it has no value. */
		empty: 'No data',
		/** What it says after its label: its ends and extremes, already written. */
		summary: ({
			first,
			last,
			max,
			min,
		}: {
			first: string;
			last: string;
			max: string;
			min: string;
		}) => `from ${first} to ${last}; lowest ${min}, highest ${max}`,
	},
	spinner: {
		label: 'Loading',
	},
	splitter: {
		separator: 'Resize the panes',
	},
	spoiler: {
		less: 'Show less',
		more: 'Show more',
	},
	stepper: {
		disabled: 'Not available',
		done: 'Completed',
		error: 'With an error',
	},
	stepperSummary: {
		position: (current: number, total: number) =>
			`Step ${current} of ${total}`,
	},
	tabs: {
		attention: 'needs attention',
	},
	tagsInput: {
		added: ['Added: {list}', 'Added: {list}'] as CountedText,
		list: 'Added items',
		remove: (tag: string) => `Remove ${tag}`,
		removed: (tag: string) => `Removed: ${tag}`,
	},
	tagsMessages: {
		max: ['At most {count} item', 'At most {count} items'] as CountedText,
		required: 'Add at least one',
		duplicate: (tag: string) => `“${tag}” is already in the list`,
	},
	timeline: {
		current: 'In progress',
		done: 'Completed',
		pending: 'Pending',
	},
	timeMessages: {
		invalid: 'Not a valid time: use hh:mm in 24 hours, for example 09:30',
		max: 'The time cannot be after {time}',
		min: 'The time cannot be before {time}',
		required: 'Type the time (hh:mm) or pick it in the panel',
	},
	timePicker: {
		clear: 'Clear',
		dialog: 'Choose a time',
		format: 'Format: hours and minutes in 24 hours, for example 09:30',
		hours: 'Hours',
		minutes: 'Minutes',
		now: 'Now',
		open: 'Open the time picker',
		times: 'Times',
	},
	toaster: {
		/** The name of the close button of each toast. */
		close: 'Close the notice',
		/** The name of the region, for assistive technology. */
		region: 'Notices',
	},
	tour: {
		back: 'Back',
		click: 'Click what is highlighted',
		close: 'Leave the tutorial',
		doIt: 'Do it for me',
		done: 'Nice! Go on whenever you like.',
		finish: 'Finish',
		/** The part of the step does not show. */
		missing: 'This part is not on the screen now; you can go on anyway.',
		navigate: 'Choose an option of what is highlighted',
		next: 'Next',
		/** «Do it for me» found nothing to press. */
		nothing: 'There is nothing to choose here: change the search.',
		type: 'Type in what is highlighted',
		count: (step: number, total: number) => `Step ${step} of ${total}`,
	},
	tree: {
		collapse: 'Collapse',
		expand: 'Expand',
		failed: 'It could not be loaded.',
		loading: 'Loading',
		retry: 'Retry',
	},
	treeSelect: {
		/** The button of the field that takes the choice away. */
		clear: 'Clear the choice',
		/** The button of the foot that unchecks all (several). */
		clearAll: 'Clear',
		/** Shown when the search leaves no node. */
		empty: 'No results',
		/** Shown in the field while nothing is chosen. */
		placeholder: 'Select…',
		/** The name and the placeholder of the search box. */
		search: 'Search',
		/** How many are chosen, in the foot (several). */
		selected: ['{count} selected', '{count} selected'] as CountedText,
		/** The name of the tree, for assistive technology. */
		tree: 'Options',
	},
	tutorials: {
		done: 'Done',
		endedTitle: 'All set!',
		failed: 'The tutorials could not be loaded',
		finish: 'Finish',
		halfway: 'Halfway',
		none: 'There are no tutorials for you',
		noResults: 'No tutorial matches the search',
		repeat: 'Repeat',
		restart: 'From the start',
		resume: 'Continue',
		search: 'Search for a tutorial',
		start: 'Start',
		title: 'Tutorials',
		description:
			'Choose what you want to learn. You can leave whenever you like.',
		/** The next tutorial, offered at the end of one. */
		following: (title: string) => `Next: ${title}`,
		steps: (count: number) => (count === 1 ? '1 step' : `${count} steps`),
		/** What the end of a tutorial says, with its title. */
		ended: (title: string) =>
			`You finished “${title}”. You can repeat it whenever you like from **Help**.`,
		/** How many the search finds, told to a reader. */
		found: (count: number) =>
			count === 1 ? '1 tutorial' : `${count} tutorials`,
	},
	userMenu: {
		menuOf: (name: string) => `Menu of ${name}`,
	},
	wizard: {
		back: 'Back',
		/** The title of the error when the error thrown has none. */
		error: 'Could not continue',
		next: 'Next',
		submit: 'Submit',
	},
	yearCalendar: {
		next: 'Next decade',
		previous: 'Previous decade',
	},
	yearMessages: {
		invalid: 'Not a valid year: use four digits, for example 2026',
		max: 'The year cannot be after {year}',
		min: 'The year cannot be before {year}',
		required: 'Type the year or pick it in the list',
	},
	yearPicker: {
		clear: 'Clear',
		dialog: 'Choose a year',
		format: 'Format: a year of four digits, for example 2026',
		open: 'Open the list of years',
		/** How the field asks for a year: one letter per digit. */
		placeholder: 'yyyy',
		thisYear: 'This year',
	},
};

/** The texts of the kit: every one, by component. */
export type UiTexts = typeof UI_TEXTS_EN;
