import {
	cleanup,
	render,
	renderHook,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { type DateRange } from '../calendar/Calendar.tsx';
import { Field } from '../field/Field.tsx';
import { FilterBar } from '../filter-bar/FilterBar.tsx';
import { DATE_RANGE_PERIODS } from './date-range.model.ts';
import { DateRangePicker, useDateRangePresets } from './DateRangePicker.tsx';

const INVALID = 'aria-invalid';
/** The periods of `useDateRangePresets`, named as in Chile. */
const PRESETS = [
	{ label: 'Últimos 7 días', range: DATE_RANGE_PERIODS.last7 },
	{ label: 'Últimos 30 días', range: DATE_RANGE_PERIODS.last30 },
	{ label: 'Este mes', range: DATE_RANGE_PERIODS.thisMonth },
	{ label: 'Mes pasado', range: DATE_RANGE_PERIODS.lastMonth },
];
const NOVEMBER = { end: '2026-11-12', start: '2026-11-05' };
const NONE = { end: '', start: '' };
const field = () => screen.getByRole<HTMLInputElement>('textbox');
const opener = () => screen.getByRole('button', { name: 'Abrir calendario' });
const dialog = () => screen.queryByRole('dialog', { name: 'Elegir período' });
const button = (name: string) => screen.getByRole('button', { name });

const Controlled = ({ initial }: { initial: DateRange }) => {
	const [range, setRange] = useState(initial);

	return (
		<>
			<DateRangePicker
				aria-label='Período'
				onValueChange={setRange}
				value={range}
			/>
			<output>{`${range.start}/${range.end}`}</output>
			<button
				onClick={() =>
					setRange({ end: '2027-01-20', start: '2027-01-10' })
				}
				type='button'
			>
				otro
			</button>
			<button onClick={() => setRange(NONE)} type='button'>
				ninguno
			</button>
		</>
	);
};

inChile();

describe(DateRangePicker, () => {
	// hooks
	beforeEach(() => {
		// a Thursday in Chile
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-11-05T15:00:00Z'));
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('is a text field that says its format, with its calendar closed', () => {
		const ref = createRef<HTMLInputElement>();

		render(
			<DateRangePicker
				aria-label='Período'
				className='extra'
				ref={ref}
			/>,
		);

		expect(ref.current).toBe(field());
		expect(field()).toHaveAttribute(
			'placeholder',
			'dd-mm-aaaa – dd-mm-aaaa',
		);
		expect(field()).toHaveAccessibleDescription(
			'Formato: fecha de inicio y de término, dd-mm-aaaa – dd-mm-aaaa, por ejemplo 01-11-2026 – 30-11-2026',
		);
		expect(opener()).toHaveAttribute('aria-expanded', 'false');
		expect(dialog()).not.toBeInTheDocument();
	});

	test('puts the dashes and the separator while the period is typed, and tells it', async () => {
		const onValueChange = vi.fn();

		render(
			<DateRangePicker
				aria-label='Período'
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.type(field(), '0511202612112026');

		expect(field()).toHaveValue('05-11-2026 – 12-11-2026');
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(NOVEMBER);

		await userEvent.type(field(), '{Backspace}');

		expect(onValueChange).toHaveBeenLastCalledWith(NONE);
	});

	test('tells when what was written is a whole period or none, never half of one', async () => {
		const onSettle = vi.fn();

		render(<DateRangePicker aria-label='Período' onSettle={onSettle} />);
		await userEvent.type(field(), '0511202612112026');
		await userEvent.type(field(), '{Backspace}');

		expect(onSettle).toHaveBeenCalledExactlyOnceWith(NOVEMBER);

		await userEvent.clear(field());

		expect(onSettle).toHaveBeenLastCalledWith(NONE);
	});

	test.each([
		['05112026', 'Falta la fecha de término: use dd-mm-aaaa – dd-mm-aaaa'],
		[
			'1211202605112026',
			'La fecha de término no puede ser anterior a la de inicio',
		],
		[
			'0111202630112026',
			'El período no puede empezar antes del 03-11-2026',
		],
		[
			'0511202631122026',
			'El período no puede terminar después del 10-12-2026',
		],
	])('says what is wrong with %s once left: «%s»', async (typed, message) => {
		render(
			<DateRangePicker
				aria-label='Período'
				max='2026-12-10'
				min='2026-11-03'
			/>,
		);

		await userEvent.type(field(), typed);

		expect(field()).not.toHaveAttribute(INVALID);

		await userEvent.click(document.body);

		expect(field()).toHaveAttribute(INVALID, 'true');
		expect(field()).toHaveAccessibleDescription(
			new RegExp(`${message}$`, 'u'),
		);
	});

	test('takes a period pasted whole, as people write it', async () => {
		const onValueChange = vi.fn();

		render(
			<DateRangePicker
				aria-label='Período'
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.click(field());
		await userEvent.paste('5/11/2026 al 12/11/2026');

		expect(field()).toHaveValue('05-11-2026 – 12-11-2026');
		expect(onValueChange).toHaveBeenLastCalledWith(NOVEMBER);
	});

	test('picks a start and an end in its calendar, then closes and gives the focus back', async () => {
		const onValueChange = vi.fn();

		render(
			<DateRangePicker
				aria-label='Período'
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.click(opener());

		expect(button('jueves, 5 de noviembre de 2026')).toHaveFocus();

		await userEvent.click(button('jueves, 5 de noviembre de 2026'));
		await userEvent.click(button('jueves, 12 de noviembre de 2026'));

		expect(field()).toHaveValue('05-11-2026 – 12-11-2026');
		expect(onValueChange).toHaveBeenLastCalledWith(NOVEMBER);
		expect(dialog()).not.toBeInTheDocument();
		expect(field()).toHaveFocus();
	});

	test('shows the start alone while the calendar waits for the end', async () => {
		const onValueChange = vi.fn();

		render(
			<DateRangePicker
				aria-label='Período'
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.click(opener());
		await userEvent.click(button('jueves, 5 de noviembre de 2026'));

		expect(field()).toHaveValue('05-11-2026');
		expect(dialog()).toBeVisible();
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('opens on the period it holds, its ends marked', async () => {
		render(
			<DateRangePicker
				aria-label='Período'
				defaultValue={{ end: '2027-01-20', start: '2027-01-10' }}
			/>,
		);

		await userEvent.click(opener());

		expect(
			screen.getByRole('grid', { name: 'enero de 2027' }),
		).toBeVisible();
		expect(
			button('domingo, 10 de enero de 2027, inicio del período'),
		).toHaveAttribute('aria-pressed', 'true');
		expect(
			button('miércoles, 20 de enero de 2027, fin del período'),
		).toHaveAttribute('aria-pressed', 'true');
	});

	test('offers the periods it is given, those out of its limits disabled', async () => {
		const onValueChange = vi.fn();

		render(
			<DateRangePicker
				aria-label='Período'
				min='2026-10-20'
				onValueChange={onValueChange}
				presets={PRESETS}
			/>,
		);

		await userEvent.click(opener());

		const presets = screen.getByRole('group', {
			name: 'Períodos frecuentes',
		});

		expect(
			within(presets)
				.getAllByRole('button')
				.map((preset) => preset.textContent),
		).toStrictEqual([
			'Últimos 7 días',
			'Últimos 30 días',
			'Este mes',
			'Mes pasado',
		]);
		expect(button('Últimos 30 días')).toBeDisabled();
		expect(button('Mes pasado')).toBeDisabled();
	});

	test('picks a period offered whole, and closes', async () => {
		const onValueChange = vi.fn();

		render(
			<DateRangePicker
				aria-label='Período'
				onValueChange={onValueChange}
				presets={PRESETS}
			/>,
		);

		await userEvent.click(opener());
		await userEvent.click(button('Últimos 7 días'));

		expect(field()).toHaveValue('30-10-2026 – 05-11-2026');
		expect(onValueChange).toHaveBeenLastCalledWith({
			end: '2026-11-05',
			start: '2026-10-30',
		});
		expect(dialog()).not.toBeInTheDocument();
	});

	test('has no presets unless given, and clears from the foot of its calendar', async () => {
		render(
			<DateRangePicker aria-label='Período' defaultValue={NOVEMBER} />,
		);

		await userEvent.click(opener());

		expect(screen.queryByRole('group')).not.toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: 'Hoy' }),
		).not.toBeInTheDocument();

		await userEvent.click(button('Limpiar'));

		expect(field()).toHaveValue('');
		expect(dialog()).not.toBeInTheDocument();
	});

	test('sends its two dates with its form, and none while the period is not valid', async () => {
		render(
			<form aria-label='Filtros'>
				<DateRangePicker
					aria-label='Período'
					endName='to'
					startName='from'
				/>
			</form>,
		);
		const sent = () => {
			const data = new FormData(
				screen.getByRole<HTMLFormElement>('form'),
			);

			return [data.get('from'), data.get('to')];
		};

		expect(sent()).toStrictEqual(['', '']);

		await userEvent.type(field(), '05112026');

		expect(sent()).toStrictEqual(['', '']);
		expect(screen.getByRole<HTMLFormElement>('form').checkValidity()).toBe(
			false,
		);

		await userEvent.type(field(), '12112026');

		expect(sent()).toStrictEqual(['2026-11-05', '2026-11-12']);
	});

	test('applies a FilterBar with both dates once the period is complete', async () => {
		const onSubmit = vi.fn();

		render(
			<FilterBar aria-label='Filtros' autoSubmit onSubmit={onSubmit}>
				<Field label='Período'>
					<DateRangePicker endName='to' startName='from' />
				</Field>
			</FilterBar>,
		);

		await userEvent.click(opener());
		await userEvent.click(button('jueves, 5 de noviembre de 2026'));

		expect(onSubmit).not.toHaveBeenCalled();

		await userEvent.click(button('jueves, 12 de noviembre de 2026'));

		const data = onSubmit.mock.lastCall?.[0] as FormData;

		expect(Object.fromEntries(data)).toStrictEqual({
			from: '2026-11-05',
			to: '2026-11-12',
		});
	});

	test('asks for a required period, its label and hint from its Field', async () => {
		render(
			<Field hint='Del ingreso al alta' label='Período' required>
				<DateRangePicker />
			</Field>,
		);

		expect(field()).toBeRequired();
		expect(screen.getByRole('textbox', { name: /Período/u })).toBe(field());

		await userEvent.type(field(), '0');
		await userEvent.type(field(), '{Backspace}');
		await userEvent.click(document.body);

		expect(field()).toHaveAccessibleDescription(
			/Escriba el período \(dd-mm-a{4} – dd-mm-a{4}\) o elíjalo en el calendario$/u,
		);
	});

	describe('controlled', () => {
		test('shows the period given and reports what is picked', async () => {
			render(<Controlled initial={NOVEMBER} />);

			expect(field()).toHaveValue('05-11-2026 – 12-11-2026');

			await userEvent.click(button('otro'));

			expect(field()).toHaveValue('10-01-2027 – 20-01-2027');

			await userEvent.click(button('ninguno'));

			expect(field()).toHaveValue('');

			await userEvent.type(field(), '0511202612112026');

			expect(screen.getByRole('status')).toHaveTextContent(
				'2026-11-05/2026-11-12',
			);
		});
	});

	test('cannot be typed in nor opened while disabled, and sends nothing', () => {
		render(
			<form aria-label='Filtros'>
				<DateRangePicker
					aria-label='Período'
					defaultValue={NOVEMBER}
					disabled
					endName='to'
					startName='from'
				/>
			</form>,
		);

		expect(field()).toBeDisabled();
		expect(opener()).toBeDisabled();
		expect(
			new FormData(screen.getByRole<HTMLFormElement>('form')).has('from'),
		).toBe(false);
	});

	test('names the usual periods in the language of the page, some or all', () => {
		const { result } = renderHook(() => useDateRangePresets());
		const some = renderHook(() =>
			useDateRangePresets(['thisMonth', 'last7']),
		);

		expect(result.current.map(({ label }) => label)).toStrictEqual(
			PRESETS.map(({ label }) => label),
		);
		expect(some.result.current.map(({ label }) => label)).toStrictEqual([
			'Este mes',
			'Últimos 7 días',
		]);
	});

	test('takes other texts and messages', async () => {
		render(
			<DateRangePicker
				aria-label='Período'
				labels={{ dialog: 'Choose a period', presets: 'Quick periods' }}
				messages={{ incomplete: 'End date missing' }}
				presets={PRESETS}
			/>,
		);

		await userEvent.type(field(), '05112026');
		await userEvent.click(document.body);

		expect(field()).toHaveAccessibleDescription(/End date missing$/u);

		await userEvent.click(opener());

		expect(
			screen.getByRole('dialog', { name: 'Choose a period' }),
		).toBeVisible();
		expect(
			screen.getByRole('group', { name: 'Quick periods' }),
		).toBeVisible();
	});
});
