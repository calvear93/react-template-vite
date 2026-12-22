import {
	EventCalendarExample,
	PeriodTimelineExample,
	ResourceScheduleExample,
} from './agenda.examples.tsx';
import {
	CalendarDemoExample,
	CalendarPeriodExample,
	DatePickerExample,
	DatePickerInFiltersExample,
	DateRangePickerExample,
	DateRangePickerInFiltersExample,
	DateTimePickerExample,
	MonthCalendarExample,
	MonthPickerExample,
	TimeExample,
	TimeGridExample,
} from './dates.examples.tsx';

/**
 * Days, hours and periods, picked or laid out on a calendar.
 *
 * @returns examples of the family
 */
export const ScheduleFamily = () => (
	<>
		<CalendarDemoExample />
		<CalendarPeriodExample />
		<DatePickerExample />
		<DatePickerInFiltersExample />
		<DateRangePickerExample />
		<DateRangePickerInFiltersExample />
		<DateTimePickerExample />
		<TimeExample />
		<TimeGridExample />
		<MonthPickerExample />
		<MonthCalendarExample />
		<PeriodTimelineExample />
		<ResourceScheduleExample />
		<EventCalendarExample />
	</>
);
