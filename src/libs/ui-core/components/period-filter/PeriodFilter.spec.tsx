import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { type DateRange } from '../calendar/Calendar.tsx';
import { FilterBar } from '../filter-bar/FilterBar.tsx';
import { PeriodFilter, type PeriodFilterProps } from './PeriodFilter.tsx';

/** The day of the application. */
const TODAY = '2026-11-30';
const OPEN = 'Abrir calendario';
const NONE = { end: '', start: '' };
const WEEK = { end: TODAY, start: '2026-11-23' };
const WEEK_TEXT = '23-11-2026 – 30-11-2026';
const LAST_DAYS = { end: TODAY, start: '2026-11-24' };
const LAST_DAYS_TEXT = '24-11-2026 – 30-11-2026';
const DECEMBER = { end: '2026-12-10', start: '2026-12-01' };
const DECEMBER_TEXT = '01-12-2026 – 10-12-2026';

const field = () => screen.getByRole<HTMLInputElement>('textbox');

const filter = (props: PeriodFilterProps = {}) => (
	<PeriodFilter aria-label='Período' {...props} />
);

/** Opens the calendar and presses what its panel offers. */
const press = async (name: string) => {
	await userEvent.click(screen.getByRole('button', { name: OPEN }));
	await userEvent.click(screen.getByRole('button', { name }));
};

inChile();

describe(PeriodFilter, () => {
	// hooks
	beforeEach(() => {
		// a day that is not the one of the application
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2027-01-10T15:00:00Z'));
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('shows the period of the address, and nothing for half of one', () => {
		const ref = createRef<HTMLInputElement>();
		const { unmount } = render(filter({ defaultValue: DECEMBER, ref }));

		expect(ref.current).toBe(field());
		expect(field()).toHaveValue(DECEMBER_TEXT);

		unmount();
		render(filter({ defaultValue: { end: '', start: '2026-12-01' } }));

		expect(field()).toHaveValue('');
	});

	test('offers the frequent periods, or others', async () => {
		const { rerender } = render(filter());

		await userEvent.click(screen.getByRole('button', { name: OPEN }));

		const presets = () =>
			within(screen.getByRole('group', { name: 'Períodos frecuentes' }))
				.getAllByRole('button')
				.map(({ textContent }) => textContent);

		expect(presets()).toStrictEqual([
			'Últimos 7 días',
			'Últimos 30 días',
			'Este mes',
			'Mes pasado',
		]);

		rerender(
			filter({
				presets: [
					{
						label: 'Hoy',
						range: (day) => ({ end: day, start: day }),
					},
				],
			}),
		);

		expect(presets()).toStrictEqual(['Hoy']);
	});

	test('counts them from the day of the application, once it is known', async () => {
		const onValueChange = vi.fn();
		const { rerender } = render(filter({ onValueChange, today: '' }));

		await press('Últimos 7 días');

		expect(onValueChange).toHaveBeenLastCalledWith({
			end: '2027-01-10',
			start: '2027-01-04',
		});

		rerender(filter({ onValueChange, today: TODAY }));
		await press('Últimos 7 días');

		expect(onValueChange).toHaveBeenLastCalledWith(LAST_DAYS);
		expect(onValueChange).toHaveBeenCalledTimes(2);
	});

	test('shows the period read for none, and does not tell it', () => {
		const onValueChange = vi.fn();
		const { rerender } = render(filter({ onValueChange }));

		expect(field()).toHaveValue('');

		rerender(filter({ onValueChange, whenEmpty: WEEK }));

		expect(field()).toHaveValue(WEEK_TEXT);

		// a later day moves it
		rerender(filter({ onValueChange, whenEmpty: LAST_DAYS }));

		expect(field()).toHaveValue(LAST_DAYS_TEXT);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('keeps the period of the person over it', () => {
		const { rerender } = render(filter({ defaultValue: DECEMBER }));

		rerender(filter({ whenEmpty: WEEK }));

		expect(field()).toHaveValue(DECEMBER_TEXT);
	});

	test('keeps what they are typing over it, also once left', async () => {
		const typing = render(filter());

		await userEvent.type(field(), '0112');
		typing.rerender(filter({ whenEmpty: WEEK }));

		expect(field()).toHaveValue('01-12');

		// left half typed: it is said to be wrong, not replaced
		await userEvent.tab();

		expect(field()).toHaveValue('01-12');
		expect(field()).toBeInvalid();
	});

	test('gives an empty field to type in, and its period back when it is left so', async () => {
		const onValueChange = vi.fn();

		render(filter({ onValueChange, whenEmpty: WEEK }));
		await userEvent.click(field());

		expect(field()).toHaveValue('');

		await userEvent.tab();

		expect(field()).toHaveValue(WEEK_TEXT);
		expect(onValueChange).not.toHaveBeenCalled();

		await userEvent.type(field(), '2411202630112026');

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(LAST_DAYS);

		// a period of the person stays when they enter the field
		await userEvent.tab();
		await userEvent.click(field());

		expect(field()).toHaveValue(LAST_DAYS_TEXT);
	});

	test('tells once that the period was cleared, not what is left of it on the way', async () => {
		const onValueChange = vi.fn();

		render(
			filter({ defaultValue: DECEMBER, onValueChange, whenEmpty: WEEK }),
		);
		// key by key: what is left of the period is not told
		await userEvent.type(field(), '{Backspace}{Backspace}');

		expect(onValueChange).not.toHaveBeenCalled();

		await userEvent.clear(field());

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(NONE);
		expect(field()).toHaveValue('');

		await userEvent.tab();

		expect(field()).toHaveValue(WEEK_TEXT);
	});

	test('tells it from the panel too', async () => {
		const onValueChange = vi.fn();

		render(filter({ onValueChange, whenEmpty: WEEK }));
		await press('Este mes');
		await press('Limpiar');

		expect(onValueChange).toHaveBeenCalledTimes(2);
		expect(onValueChange).toHaveBeenLastCalledWith(NONE);
	});

	test('is moved by its parent', async () => {
		const Controlled = () => {
			const [period, setPeriod] = useState<DateRange>(DECEMBER);

			return (
				<>
					{filter({
						onValueChange: setPeriod,
						value: period,
						whenEmpty: WEEK,
					})}
					<button onClick={() => setPeriod(NONE)} type='button'>
						ninguno
					</button>
				</>
			);
		};

		render(<Controlled />);

		expect(field()).toHaveValue(DECEMBER_TEXT);

		await userEvent.click(screen.getByRole('button', { name: 'ninguno' }));

		expect(field()).toHaveValue(WEEK_TEXT);

		await userEvent.type(field(), '2411202630112026');

		expect(field()).toHaveValue(LAST_DAYS_TEXT);
	});

	describe('in filters that apply by themselves', () => {
		const applied: Record<string, FormDataEntryValue>[] = [];
		const wait = () =>
			act(async () => {
				await vi.advanceTimersByTimeAsync(1000);
			});

		// hooks
		beforeEach(() => {
			vi.useFakeTimers({
				shouldAdvanceTime: true,
				toFake: ['setTimeout', 'clearTimeout', 'Date'],
			});
			applied.length = 0;
			render(
				<FilterBar
					aria-label='Filtros'
					autoSubmit
					onSubmit={(data) => applied.push(Object.fromEntries(data))}
				>
					{filter({
						endName: 'to',
						startName: 'from',
						today: TODAY,
						whenEmpty: LAST_DAYS,
					})}
					<button type='reset'>Limpiar filtros</button>
				</FilterBar>,
			);
		});

		// tests
		test('sends nothing for the period shown for none, entered and left too', async () => {
			expect(
				Object.fromEntries(
					new FormData(screen.getByRole<HTMLFormElement>('search')),
				),
			).toStrictEqual({ from: '', to: '' });

			await userEvent.click(field());
			await userEvent.tab();
			await wait();

			expect(applied).toStrictEqual([]);
		});

		test('sends a period once, with both ends, and its days again when they are picked', async () => {
			await press('Mes pasado');
			await wait();
			// the same days as the ones shown for none: a period of the person, which stays
			await press('Últimos 7 días');
			await wait();
			await userEvent.click(field());

			expect(applied).toStrictEqual([
				{ from: '2026-10-01', to: '2026-10-31' },
				{ from: '2026-11-24', to: TODAY },
			]);
			expect(field()).toHaveValue(LAST_DAYS_TEXT);
		});

		test('goes back to the period for none with its form', async () => {
			await press('Mes pasado');
			await wait();
			await userEvent.click(
				screen.getByRole('button', { name: 'Limpiar filtros' }),
			);
			await wait();

			expect(applied).toStrictEqual([
				{ from: '2026-10-01', to: '2026-10-31' },
				{ from: '', to: '' },
			]);
			expect(field()).toHaveValue(LAST_DAYS_TEXT);
		});
	});
});
