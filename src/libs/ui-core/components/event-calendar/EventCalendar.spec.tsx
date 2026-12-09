import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	EventCalendar,
	type EventCalendarEvent,
	type EventCalendarProps,
} from './EventCalendar.tsx';

inChile();

const TUESDAY = 'martes, 8 de diciembre de 2026';
const WEEK = 'Semana del 7 al 13 de diciembre de 2026';
const CONTROL: EventCalendarEvent = {
	id: 'c1',
	description: 'Box 4, Dr. Rojas',
	end: '2026-12-08T10:00',
	start: '2026-12-08T09:30',
	title: 'Control traumatología',
	tone: 'info',
};
const EVENTS: EventCalendarEvent[] = [
	CONTROL,
	{
		id: 'c2',
		end: '2026-12-08T10:30',
		start: '2026-12-08T09:45',
		title: 'Control kinesiología',
	},
	{ id: 'e1', start: '2026-12-08T11:00', title: 'Curación' },
	{ id: 'e2', start: '2026-12-08T12:00', title: 'Radiografía' },
	{ id: 'f1', start: '2026-12-08', title: 'Feriado' },
	{
		id: 't1',
		end: '2026-12-10T08:00',
		start: '2026-12-09T20:00',
		title: 'Turno noche',
		tone: 'brand',
	},
	{
		id: 'l1',
		allDay: true,
		end: '2026-12-16',
		start: '2026-12-10',
		title: 'Licencia médica',
		tone: 'warning',
	},
	{ id: 'x1', start: 'no es una fecha', title: 'Sin fecha' },
];
const LEAVE =
	'Licencia médica, jueves, 10 de diciembre de 2026 – miércoles, 16 de diciembre de 2026';

const MONTH = 'diciembre de 2026';
const WEDNESDAY = 'miércoles, 9 de diciembre de 2026';

const grid = (name: string) => screen.getByRole('grid', { name });
const inGrid = (name: string) => within(grid(name));
const button = (name: string) => screen.getByRole('button', { name });
const day = (name: string) => button(name);
const column = (name: string) => screen.getByRole('list', { name });

/** The items of a grid that hold an event: where its bars are placed. */
const piecesOf = (gridName: string, name: string) =>
	inGrid(gridName)
		.getAllByRole('listitem')
		.filter((item) => within(item).queryByRole('button', { name }));

/** The «now» lines of the column of a day: hidden from assistive technology. */
const nowLines = (name: string) =>
	within(column(name))
		.getAllByRole('listitem', { hidden: true })
		.filter((item) => 'now' in item.dataset);

describe(EventCalendar, () => {
	const renderCalendar = (props: Partial<EventCalendarProps> = {}) =>
		render(<EventCalendar events={EVENTS} {...props} />);

	// hooks
	beforeEach(() => {
		// a Tuesday in Chile, at 10:30 (summer time, UTC-3)
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-12-08T13:30:00Z'));
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	describe('the toolbar', () => {
		test('shows the month of today, with its period in words and both views', () => {
			renderCalendar();

			expect(grid(MONTH)).toBeVisible();
			expect(screen.getByText('diciembre de 2026')).toHaveAttribute(
				'aria-live',
				'polite',
			);
			expect(button('Mes anterior')).toBeEnabled();
			expect(button('Mes siguiente')).toBeEnabled();
			expect(button('Hoy')).toBeEnabled();
		});

		test('offers the month and the week, the month chosen', () => {
			renderCalendar();

			expect(
				within(screen.getByRole('radiogroup', { name: 'Vista' }))
					.getAllByRole('radio')
					.map((radio) => (radio as HTMLInputElement).checked),
			).toStrictEqual([true, false]);
		});

		test('goes to the month before and after, and back to today', async () => {
			const onDateChange = vi.fn<(date: string) => void>();

			renderCalendar({ onDateChange });

			await userEvent.click(button('Mes siguiente'));

			expect(grid('enero de 2027')).toBeVisible();
			expect(onDateChange).toHaveBeenLastCalledWith('2027-01-08');

			await userEvent.click(button('Hoy'));
			await userEvent.click(button('Mes anterior'));

			expect(grid('noviembre de 2026')).toBeVisible();
			expect(onDateChange).toHaveBeenLastCalledWith('2026-11-08');
		});

		test('changes to the week of the anchored day, and moves by weeks', async () => {
			const onViewChange = vi.fn<(view: 'month' | 'week') => void>();

			renderCalendar({ onViewChange });

			await userEvent.click(
				screen.getByRole('radio', { name: 'Semana' }),
			);

			expect(onViewChange).toHaveBeenCalledWith('week');
			expect(grid(WEEK)).toBeVisible();

			await userEvent.click(button('Semana siguiente'));

			expect(
				grid('Semana del 14 al 20 de diciembre de 2026'),
			).toBeVisible();

			await userEvent.click(button('Semana anterior'));
			await userEvent.click(button('Semana anterior'));

			expect(
				grid('Semana del 30 de noviembre al 6 de diciembre de 2026'),
			).toBeVisible();
		});

		test('stays where its owner says while it is controlled', async () => {
			const onDateChange = vi.fn<(date: string) => void>();
			const onViewChange = vi.fn<(view: 'month' | 'week') => void>();

			renderCalendar({
				date: '2026-11-05',
				onDateChange,
				onViewChange,
				view: 'month',
			});

			await userEvent.click(button('Mes siguiente'));
			await userEvent.click(
				screen.getByRole('radio', { name: 'Semana' }),
			);

			expect(onDateChange).toHaveBeenCalledWith('2026-12-05');
			expect(onViewChange).toHaveBeenCalledWith('week');
			expect(grid('noviembre de 2026')).toBeVisible();
		});

		test('does not leave its limits', () => {
			renderCalendar({ max: '2026-12-20', min: '2026-12-03' });

			expect(button('Mes anterior')).toBeDisabled();
			expect(button('Mes siguiente')).toBeDisabled();
			expect(
				day('miércoles, 2 de diciembre de 2026, sin eventos'),
			).toBeDisabled();
			expect(
				day('lunes, 21 de diciembre de 2026, sin eventos'),
			).toBeDisabled();
			expect(
				day('jueves, 3 de diciembre de 2026, sin eventos'),
			).toBeEnabled();
		});

		test('has no «Hoy» to go to when today is out of its limits', () => {
			renderCalendar({ defaultDate: '2026-11-05', max: '2026-11-30' });

			expect(grid('noviembre de 2026')).toBeVisible();
			expect(button('Hoy')).toBeDisabled();
		});
	});

	describe('the month', () => {
		test('is a grid of six weeks from Monday, today marked', () => {
			renderCalendar();

			expect(inGrid(MONTH).getAllByRole('row')).toHaveLength(6);
			expect(inGrid(MONTH).getAllByRole('gridcell')).toHaveLength(42);
			expect(
				within(inGrid(MONTH).getAllByRole('gridcell')[0]).getByRole(
					'button',
				),
			).toHaveAccessibleName(
				'lunes, 30 de noviembre de 2026, sin eventos',
			);
			expect(day(`${TUESDAY}, 5 eventos`)).toHaveAttribute(
				'aria-current',
				'date',
			);
			expect(day(`${WEDNESDAY}, 1 evento`)).not.toHaveAttribute(
				'aria-current',
			);
		});

		test('heads its days with the short names of the week, from Monday', () => {
			renderCalendar();

			for (const name of [
				'lun',
				'mar',
				'mié',
				'jue',
				'vie',
				'sáb',
				'dom',
			])
				expect(screen.getByText(name)).toBeInTheDocument();
		});

		test('names each event by its title, its day and its times, and opens it', async () => {
			const onEventOpen = vi.fn<(event: EventCalendarEvent) => void>();

			renderCalendar({ onEventOpen });

			const control = inGrid(MONTH).getByRole('button', {
				name: `Control traumatología, ${TUESDAY}, 09:30 – 10:00`,
			});

			expect(control).toHaveTextContent('09:30Control traumatología');
			expect(control).toHaveAttribute('data-tone', 'info');
			expect(control).toHaveAccessibleDescription('Box 4, Dr. Rojas');

			await userEvent.click(control);

			expect(onEventOpen).toHaveBeenCalledWith(CONTROL);
		});

		test('draws an all-day event as a bar, a timed one as a chip', () => {
			renderCalendar();

			expect(
				inGrid(MONTH).getByRole('button', {
					name: `Feriado, ${TUESDAY}, todo el día`,
				}),
			).toHaveAttribute('data-kind', 'bar');
			expect(
				inGrid(MONTH).getByRole('button', {
					name: /^Control kinesiología/u,
				}),
			).toHaveAttribute('data-kind', 'chip');
		});

		test('draws an event of several days as a bar in each of its weeks', () => {
			renderCalendar();

			const [first, second] = piecesOf(MONTH, LEAVE);

			// Thursday to Sunday, then Monday to Wednesday
			expect(first.style.getPropertyValue('--ui-ecal-span')).toBe('4');
			expect(first).toHaveAttribute('data-after');
			expect(first).not.toHaveAttribute('data-before');
			expect(second.style.getPropertyValue('--ui-ecal-span')).toBe('3');
			expect(second).toHaveAttribute('data-before');
		});

		test('keeps a bar in its lane through its days, under the one that started before', () => {
			renderCalendar();

			// the night shift, a bar over its two days, takes the first lane
			expect(
				piecesOf(MONTH, LEAVE)[0].style.getPropertyValue(
					'--ui-ecal-lane',
				),
			).toBe('2');
		});

		test('keeps the events over its limit behind «+n más», which opens them', async () => {
			const onEventOpen = vi.fn<(event: EventCalendarEvent) => void>();

			renderCalendar({ onEventOpen });

			const rest = () =>
				screen.getByRole('dialog', { name: `2 más, ${TUESDAY}` });

			expect(
				inGrid(MONTH).queryByRole('button', { name: /^Radiografía/u }),
			).not.toBeInTheDocument();
			expect(button(`2 más, ${TUESDAY}`)).toHaveTextContent('+2 más');

			await userEvent.click(button(`2 más, ${TUESDAY}`));

			expect(
				within(rest())
					.getAllByRole('button')
					.map((item) => item.textContent),
			).toStrictEqual([
				'11:00 – 11:30Curación',
				'12:00 – 12:30Radiografía',
			]);

			await userEvent.click(
				within(rest()).getByRole('button', { name: /^Curación/u }),
			);

			expect(onEventOpen).toHaveBeenCalledWith(EVENTS[2]);
		});

		test('shows as many events per day as it is told', () => {
			renderCalendar({ maxEvents: 5 });

			expect(
				screen.queryByRole('button', { name: /más,/u }),
			).not.toBeInTheDocument();
			expect(
				inGrid(MONTH).getByRole('button', {
					name: /^Radiografía/u,
				}),
			).toBeVisible();
		});

		test('anchors the day pressed, which takes the Tab stop and the selection', async () => {
			const onDateChange = vi.fn<(date: string) => void>();

			renderCalendar({ onDateChange });

			const wednesday = day(`${WEDNESDAY}, 1 evento`);

			expect(day(`${TUESDAY}, 5 eventos`)).toHaveAttribute(
				'tabindex',
				'0',
			);
			expect(wednesday).toHaveAttribute('tabindex', '-1');

			await userEvent.click(wednesday);

			expect(onDateChange).toHaveBeenCalledWith('2026-12-09');
			expect(wednesday).toHaveAttribute('tabindex', '0');
			expect(
				screen.getByRole('gridcell', { selected: true }),
			).toContainElement(wednesday);
		});

		test('lists the events of the anchored day under the grid, or says it has none', async () => {
			renderCalendar();

			const agenda = () =>
				within(
					screen.getByRole('region', {
						name: `Eventos del ${TUESDAY}`,
					}),
				);

			expect(
				agenda()
					.getAllByRole('button')
					.map((item) => item.textContent),
			).toStrictEqual([
				'todo el díaFeriado',
				'09:30 – 10:00Control traumatologíaBox 4, Dr. Rojas',
				'09:45 – 10:30Control kinesiología',
				'11:00 – 11:30Curación',
				'12:00 – 12:30Radiografía',
			]);

			await userEvent.click(
				day('lunes, 7 de diciembre de 2026, sin eventos'),
			);

			expect(
				within(
					screen.getByRole('region', {
						name: 'Eventos del lunes, 7 de diciembre de 2026',
					}),
				).getByText('Sin eventos'),
			).toBeVisible();
		});

		test('marks each day with a dot per event, three at most, and its count', () => {
			renderCalendar();

			const tuesday = day(`${TUESDAY}, 5 eventos`);

			expect(
				within(tuesday)
					.getAllByRole('presentation', { hidden: true })
					.map((dot) => dot.dataset.tone),
			).toStrictEqual(['neutral', 'info', 'neutral']);
			// its number, then its count
			expect(tuesday).toHaveTextContent(/^85$/u);
		});
	});

	describe('the keyboard', () => {
		test('moves the day with the arrows, Home and End', async () => {
			renderCalendar();

			day(`${TUESDAY}, 5 eventos`).focus();
			await userEvent.keyboard('{ArrowRight}');

			expect(day(`${WEDNESDAY}, 1 evento`)).toHaveFocus();

			await userEvent.keyboard('{ArrowDown}{Home}');

			expect(
				day('lunes, 14 de diciembre de 2026, 1 evento'),
			).toHaveFocus();

			await userEvent.keyboard('{End}{ArrowUp}{ArrowLeft}');

			expect(
				day('sábado, 12 de diciembre de 2026, 1 evento'),
			).toHaveFocus();
		});

		test('changes the period with PageUp and PageDown, the focus kept on the day', async () => {
			renderCalendar();

			day(`${TUESDAY}, 5 eventos`).focus();
			await userEvent.keyboard('{PageDown}');

			expect(grid('enero de 2027')).toBeVisible();
			expect(
				day('viernes, 8 de enero de 2027, sin eventos'),
			).toHaveFocus();

			await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');

			expect(grid('enero de 2026')).toBeVisible();
		});

		test('in a week, moves along its days and to the weeks around', async () => {
			renderCalendar({ defaultView: 'week' });

			day(`${TUESDAY}, 5 eventos`).focus();
			await userEvent.keyboard('{ArrowDown}{End}');

			expect(
				day('domingo, 13 de diciembre de 2026, 1 evento'),
			).toHaveFocus();

			await userEvent.keyboard('{ArrowRight}');

			expect(
				grid('Semana del 14 al 20 de diciembre de 2026'),
			).toBeVisible();
			expect(
				day('lunes, 14 de diciembre de 2026, 1 evento'),
			).toHaveFocus();

			await userEvent.keyboard('{PageUp}{PageUp}');

			expect(
				day('lunes, 30 de noviembre de 2026, sin eventos'),
			).toHaveFocus();
		});

		test('stops at its limits', async () => {
			renderCalendar({ max: '2026-12-09' });

			day(`${TUESDAY}, 5 eventos`).focus();
			await userEvent.keyboard('{PageDown}');

			expect(day(`${WEDNESDAY}, 1 evento`)).toHaveFocus();

			await userEvent.keyboard('{ArrowRight}');

			expect(day(`${WEDNESDAY}, 1 evento`)).toHaveFocus();
		});
	});

	describe('the week', () => {
		test('is a grid of its seven days, each with the list of its timed events', () => {
			renderCalendar({ defaultView: 'week' });

			expect(inGrid(WEEK).getAllByRole('gridcell')).toHaveLength(7);
			expect(day(`${TUESDAY}, 5 eventos`)).toHaveAttribute(
				'aria-current',
				'date',
			);
			expect(
				within(column(TUESDAY))
					.getAllByRole('button')
					.map((item) => item.textContent),
			).toStrictEqual([
				'09:30 – 10:00Control traumatologíaBox 4, Dr. Rojas',
				'09:45 – 10:30Control kinesiología',
				'11:00 – 11:30Curación',
				'12:00 – 12:30Radiografía',
			]);
			expect(
				within(column('lunes, 7 de diciembre de 2026')).getByText(
					'Sin eventos',
				),
			).toBeInTheDocument();
		});

		test('places each event by its times, overlapping ones side by side', () => {
			renderCalendar({ dayEnd: 14, dayStart: 8, defaultView: 'week' });

			const [first, second, third] = within(column(TUESDAY)).getAllByRole(
				'listitem',
			);

			// the night shift makes the week show the whole day
			expect(
				Number.parseFloat(
					first.style.getPropertyValue('--ui-ecal-top'),
				),
			).toBeCloseTo((9.5 / 24) * 100);
			expect(
				Number.parseFloat(
					first.style.getPropertyValue('--ui-ecal-height'),
				),
			).toBeCloseTo((0.5 / 24) * 100);
			expect(first).toHaveAttribute('data-lanes', '2');
			expect(second).toHaveAttribute('data-lane', '1');
			expect(third).toHaveAttribute('data-lanes', '1');
		});

		test('shows the hours asked for when every event fits in them', () => {
			renderCalendar({
				dayEnd: 14,
				dayStart: 8,
				defaultView: 'week',
				events: EVENTS.slice(0, 4),
			});

			const [first] = within(column(TUESDAY)).getAllByRole('listitem');

			expect(first.style.getPropertyValue('--ui-ecal-top')).toBe('25%');
			expect(screen.getByText('08:00')).toBeInTheDocument();
			expect(screen.getByText('14:00')).toBeInTheDocument();
			expect(screen.queryByText('07:00')).not.toBeInTheDocument();
		});

		test('cuts at midnight an event that crosses it', () => {
			renderCalendar({ defaultView: 'week' });

			const name =
				'Turno noche, miércoles, 9 de diciembre de 2026, 20:00 – jueves, 10 de diciembre de 2026, 08:00';

			expect(
				within(column(WEDNESDAY)).getByRole('button', { name }),
			).toBeInTheDocument();
			expect(
				within(column('jueves, 10 de diciembre de 2026')).getByRole(
					'button',
					{ name },
				),
			).toBeInTheDocument();
		});

		test('puts the all-day events on top, in the cells of its grid', () => {
			renderCalendar({ defaultView: 'week' });

			expect(
				inGrid(WEEK).getByRole('button', {
					name: `Feriado, ${TUESDAY}, todo el día`,
				}),
			).toBeInTheDocument();
			expect(
				piecesOf(WEEK, LEAVE)[0].style.getPropertyValue(
					'--ui-ecal-span',
				),
			).toBe('4');
			expect(
				inGrid(WEEK).queryByRole('button', { name: /^Curación/u }),
			).not.toBeInTheDocument();
		});

		test('draws the «now» line on today, at its time', () => {
			renderCalendar({ defaultView: 'week' });

			expect(nowLines(TUESDAY)).toHaveLength(1);
			expect(
				Number.parseFloat(nowLines(TUESDAY)[0].style.insetBlockStart),
			).toBeCloseTo((10.5 / 24) * 100);
			expect(nowLines(WEDNESDAY)).toHaveLength(0);
			expect(screen.getByText('10:30')).toBeInTheDocument();
		});

		test('has no «now» line in another week, and takes the moment given', async () => {
			renderCalendar({
				defaultView: 'week',
				now: Date.parse('2026-12-09T15:20:00Z'),
			});

			expect(nowLines(WEDNESDAY)).toHaveLength(1);
			expect(screen.getByText('12:20')).toBeInTheDocument();

			await userEvent.click(button('Semana siguiente'));

			expect(screen.queryByText('12:20')).not.toBeInTheDocument();
		});

		test('moves the «now» line with the clock, every minute', () => {
			vi.useFakeTimers({ now: Date.parse('2026-12-08T13:30:00Z') });
			renderCalendar({ defaultView: 'week' });

			act(() => {
				vi.advanceTimersByTime(60_000);
			});

			expect(screen.getByText('10:31')).toBeInTheDocument();
		});
	});

	describe('a new event', () => {
		test('is not offered without a listener', () => {
			renderCalendar();

			expect(
				screen.queryByRole('button', { name: /Nuevo evento/u }),
			).not.toBeInTheDocument();
		});

		test('is asked for the anchored day, in its cell and in its list', async () => {
			const onSlotSelect = vi.fn<(moment: string) => void>();

			renderCalendar({ onSlotSelect });

			await userEvent.click(
				inGrid(MONTH).getByRole('button', {
					name: `Nuevo evento, ${TUESDAY}`,
				}),
			);
			await userEvent.click(button('Nuevo evento'));

			expect(onSlotSelect.mock.calls).toStrictEqual([
				['2026-12-08'],
				['2026-12-08'],
			]);
		});

		test('is asked for any other day by the slot under its cell, which anchors it', async () => {
			const onDateChange = vi.fn<(date: string) => void>();
			const onSlotSelect = vi.fn<(moment: string) => void>();

			renderCalendar({ max: '2026-12-20', onDateChange, onSlotSelect });

			const slot = button(
				'Nuevo evento, viernes, 4 de diciembre de 2026',
			);

			// only the one of the anchored day is a Tab stop
			expect(slot).toHaveAttribute('tabindex', '-1');
			expect(button(`Nuevo evento, ${TUESDAY}`)).toHaveAttribute(
				'tabindex',
				'0',
			);
			expect(
				screen.queryByRole('button', {
					name: 'Nuevo evento, lunes, 21 de diciembre de 2026',
				}),
			).not.toBeInTheDocument();

			await userEvent.click(slot);

			expect(onDateChange).toHaveBeenCalledWith('2026-12-04');
			expect(onSlotSelect).toHaveBeenCalledWith('2026-12-04');
		});

		test('is not asked by a press on a day or on an event', async () => {
			const onSlotSelect = vi.fn<(moment: string) => void>();

			renderCalendar({ onSlotSelect });

			await userEvent.click(day(`${WEDNESDAY}, 1 evento`));
			await userEvent.click(
				inGrid(MONTH).getByRole('button', {
					name: /^Turno noche/u,
				}),
			);

			expect(onSlotSelect).not.toHaveBeenCalled();
		});

		test('is asked for an hour of a day of the week, out of the Tab order', async () => {
			const onSlotSelect = vi.fn<(moment: string) => void>();

			renderCalendar({
				dayEnd: 12,
				dayStart: 8,
				defaultView: 'week',
				events: [],
				onSlotSelect,
			});

			const slot = button(
				'Nuevo evento, miércoles, 9 de diciembre de 2026, 09:00',
			);

			expect(slot).toHaveAttribute('tabindex', '-1');
			expect(
				screen.getAllByRole('button', {
					name: /^Nuevo evento, miércoles, 9 de diciembre de 2026, \d/u,
				}),
			).toHaveLength(4);

			await userEvent.click(slot);
			await userEvent.click(button(`Nuevo evento, ${TUESDAY}`));

			expect(onSlotSelect.mock.calls).toStrictEqual([
				['2026-12-09T09:00'],
				['2026-12-08'],
			]);
		});
	});

	describe('as a component of the kit', () => {
		test('gives its root the class, the ref and the native props given', () => {
			const ref = createRef<HTMLDivElement>();

			renderCalendar({
				'aria-label': 'Agenda',
				className: 'extra',
				ref,
			});

			expect(ref.current).toHaveClass('extra');
			expect(ref.current).toHaveAttribute('aria-label', 'Agenda');
			expect(ref.current).toHaveAttribute('data-view', 'month');
		});

		test('takes other texts, and keeps its own for one given as undefined', () => {
			renderCalendar({
				events: [],
				labels: {
					count: ['{count} cita', '{count} citas'],
					countNone: 'sin citas',
					noEvents: undefined,
					today: 'Ir a hoy',
				},
			});

			expect(button('Ir a hoy')).toBeVisible();
			expect(day(`${TUESDAY}, sin citas`)).toBeVisible();
			expect(screen.getByText('Sin eventos')).toBeVisible();
		});

		test('is a calendar with no events too', () => {
			renderCalendar({ events: [] });

			expect(inGrid(MONTH).getAllByRole('button')).toHaveLength(42);
			expect(screen.getByText('Sin eventos')).toBeVisible();
		});
	});
});
