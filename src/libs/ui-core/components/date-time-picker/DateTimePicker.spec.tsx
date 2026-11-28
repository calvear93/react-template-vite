import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Field } from '../field/Field.tsx';
import { DateTimePicker } from './DateTimePicker.tsx';

const LABEL = 'Fecha y hora';
const TYPED = '05-11-2026 09:30';
const VALUE = '2026-11-05T09:30';
const TODAY = 'jueves, 5 de noviembre de 2026';
const INVALID = 'aria-invalid';

const field = () => screen.getByRole<HTMLInputElement>('textbox');
const opener = () =>
	screen.getByRole('button', { name: 'Abrir calendario y hora' });
const dialog = () =>
	screen.queryByRole('dialog', { name: 'Elegir fecha y hora' });
const button = (name: string) => screen.getByRole('button', { name });
const option = (list: string, name: string) =>
	within(screen.getByRole('listbox', { name: list })).getByRole('option', {
		name,
	});
/** Out of the field and of its own button: where what is wrong is said. */
const leave = async () => {
	await userEvent.tab();
	await userEvent.tab();
};

const Controlled = () => {
	const [value, setValue] = useState(VALUE);

	return (
		<>
			<DateTimePicker
				aria-label={LABEL}
				onValueChange={setValue}
				value={value}
			/>
			<output>{value}</output>
			<button onClick={() => setValue('2027-01-15T18:45')} type='button'>
				otra
			</button>
		</>
	);
};

inChile();

describe(DateTimePicker, () => {
	// hooks
	beforeEach(() => {
		// Thursday 5 November 2026, 12:00 in Chile
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-11-05T15:00:00Z'));
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('is a text field that says its format, with its panel closed', () => {
		const ref = createRef<HTMLInputElement>();

		render(
			<DateTimePicker aria-label={LABEL} className='extra' ref={ref} />,
		);

		expect(ref.current).toBe(field());
		expect(field()).toHaveAccessibleDescription(
			'Formato: dd-mm-aaaa hh:mm en 24 horas, por ejemplo 25-11-2026 09:30',
		);
		expect(field()).toHaveAttribute('placeholder', 'dd-mm-aaaa hh:mm');
		expect(dialog()).not.toBeInTheDocument();
	});

	test('shapes what is typed and tells its value once it is whole', async () => {
		const onValueChange = vi.fn();

		render(
			<DateTimePicker aria-label={LABEL} onValueChange={onValueChange} />,
		);

		await userEvent.type(field(), '05112026');
		expect(field()).toHaveValue('05-11-2026');
		expect(onValueChange).not.toHaveBeenCalled();

		await userEvent.type(field(), '0930');
		expect(field()).toHaveValue(TYPED);
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(VALUE);
	});

	test('takes a date and a time pasted whole', async () => {
		render(<DateTimePicker aria-label={LABEL} />);

		await userEvent.click(field());
		await userEvent.paste('5/11/2026 9:30');

		expect(field()).toHaveValue(TYPED);
	});

	test('types what is pasted and is no whole date and time', async () => {
		render(<DateTimePicker aria-label={LABEL} />);

		await userEvent.click(field());
		await userEvent.paste('0511');

		expect(field()).toHaveValue('05-11');
	});

	test('leaves a paste to whoever handles it', async () => {
		render(
			<DateTimePicker
				aria-label={LABEL}
				onPaste={(event) => event.preventDefault()}
			/>,
		);

		await userEvent.click(field());
		await userEvent.paste('5/11/2026 9:30');

		expect(field()).toHaveValue('');
	});

	test.each([
		[
			'05-11-2026',
			'Falta la hora: escriba dd-mm-aaaa hh:mm o elíjala en el panel',
		],
		[
			'31-02-2026 10:00',
			'Fecha y hora no válidas: use dd-mm-aaaa hh:mm, por ejemplo 25-11-2026 09:30',
		],
	])(
		'says what is wrong with «%s» once it is left',
		async (typed, message) => {
			render(<DateTimePicker aria-label={LABEL} />);

			await userEvent.type(field(), typed.replaceAll(/\D/gu, ''));
			expect(field()).not.toHaveAttribute(INVALID);

			await leave();

			expect(field()).toHaveAttribute(INVALID, 'true');
			expect(field()).toHaveAccessibleDescription(
				expect.stringContaining(message),
			);
		},
	);

	test.each([
		[
			'04112026 2300',
			{ min: '2026-11-05T08:00' },
			'anteriores al 05-11-2026 08:00',
		],
		[
			'05112026 1900',
			{ max: '2026-11-05T18:30' },
			'posteriores al 05-11-2026 18:30',
		],
	])('says «%s» is out of %j', async (typed, limits, message) => {
		render(<DateTimePicker aria-label={LABEL} {...limits} />);

		await userEvent.type(field(), typed.replaceAll(/\D/gu, ''));
		await leave();

		expect(field()).toHaveAccessibleDescription(
			expect.stringContaining(message),
		);
	});

	test('opens on the calendar, its day with the focus and the time beside it', async () => {
		render(<DateTimePicker aria-label={LABEL} />);

		await userEvent.click(opener());

		expect(dialog()).toBeVisible();
		expect(button(TODAY)).toHaveFocus();
		expect(screen.getByRole('group', { name: 'Hora' })).toBeInTheDocument();
		expect(
			screen.getByRole('listbox', { name: 'Horas' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('listbox', { name: 'Minutos' }),
		).toBeInTheDocument();
	});

	test('keeps the panel for the time once a day is picked, and an hour', async () => {
		const onValueChange = vi.fn();

		render(
			<DateTimePicker
				aria-label={LABEL}
				minuteStep={15}
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.click(opener());
		await userEvent.keyboard('{ArrowDown}{Enter}');

		expect(field()).toHaveValue('12-11-2026');
		expect(dialog()).toBeVisible();

		await userEvent.click(option('Horas', '14'));
		expect(field()).toHaveValue('12-11-2026 14:00');
		expect(dialog()).toBeVisible();
		expect(onValueChange).toHaveBeenLastCalledWith('2026-11-12T14:00');
	});

	test('ends with the minutes, the focus back on the field', async () => {
		const onValueChange = vi.fn();

		render(
			<DateTimePicker
				aria-label={LABEL}
				defaultValue='2026-11-12T14:00'
				minuteStep={15}
				onValueChange={onValueChange}
			/>,
		);

		await userEvent.click(opener());
		await userEvent.click(option('Minutos', '45'));

		expect(field()).toHaveValue('12-11-2026 14:45');
		expect(onValueChange).toHaveBeenLastCalledWith('2026-11-12T14:45');
		expect(dialog()).not.toBeInTheDocument();
		expect(field()).toHaveFocus();
	});

	test('keeps the time when another day is picked, and closes', async () => {
		render(<DateTimePicker aria-label={LABEL} defaultValue={VALUE} />);

		await userEvent.click(opener());
		await userEvent.click(button('viernes, 6 de noviembre de 2026'));

		expect(field()).toHaveValue('06-11-2026 09:30');
		expect(dialog()).not.toBeInTheDocument();
	});

	test('takes a time picked before any day for today', async () => {
		render(<DateTimePicker aria-label={LABEL} />);

		await userEvent.click(opener());
		await userEvent.click(option('Horas', '08'));

		expect(field()).toHaveValue('05-11-2026 08:00');
	});

	test('limits the time on the first and the last day only', async () => {
		render(
			<DateTimePicker
				aria-label={LABEL}
				defaultValue='2026-11-05T10:00'
				max='2026-11-10T12:00'
				min={VALUE}
			/>,
		);

		await userEvent.click(opener());

		expect(option('Horas', '08')).toBeDisabled();
		expect(option('Horas', '09')).toBeEnabled();

		// an hour alone is kept within the limits of its day
		await userEvent.click(option('Horas', '09'));
		expect(field()).toHaveValue(TYPED);

		await userEvent.click(button('viernes, 6 de noviembre de 2026'));
		await userEvent.click(opener());

		expect(option('Horas', '08')).toBeEnabled();
		expect(button('miércoles, 11 de noviembre de 2026')).toBeDisabled();
	});

	test('takes this minute with «Ahora», and clears with «Limpiar»', async () => {
		const onValueChange = vi.fn();

		render(
			<DateTimePicker aria-label={LABEL} onValueChange={onValueChange} />,
		);

		await userEvent.click(opener());
		await userEvent.click(button('Ahora'));

		expect(field()).toHaveValue('05-11-2026 12:00');
		expect(onValueChange).toHaveBeenLastCalledWith('2026-11-05T12:00');

		await userEvent.click(opener());
		await userEvent.click(button('Limpiar'));

		expect(field()).toHaveValue('');
		expect(onValueChange).toHaveBeenLastCalledWith('');
	});

	test('does not offer «Ahora» out of its limits', async () => {
		render(<DateTimePicker aria-label={LABEL} max='2026-11-05T11:00' />);

		await userEvent.click(opener());

		expect(button('Ahora')).toBeDisabled();
	});

	test('follows a controlled value', async () => {
		render(<Controlled />);

		expect(field()).toHaveValue(TYPED);

		await userEvent.click(button('otra'));

		expect(field()).toHaveValue('15-01-2027 18:45');
	});

	test('sends its value with its form, and goes back to the first one on a reset', async () => {
		render(
			<form aria-label='Evento'>
				<DateTimePicker
					aria-label={LABEL}
					defaultValue={VALUE}
					name='occurredAt'
				/>
				<button type='reset'>Deshacer</button>
			</form>,
		);
		const sent = () =>
			new FormData(screen.getByRole<HTMLFormElement>('form')).get(
				'occurredAt',
			);

		expect(sent()).toBe(VALUE);

		await userEvent.clear(field());
		expect(sent()).toBe('');

		await userEvent.click(button('Deshacer'));

		expect(field()).toHaveValue(TYPED);
	});

	test('takes its label, hint and required from a Field', async () => {
		render(
			<Field hint='La del accidente' label={LABEL} required>
				<DateTimePicker />
			</Field>,
		);

		expect(screen.getByRole('textbox', { name: LABEL })).toBeRequired();
		expect(field()).toHaveAccessibleDescription(
			expect.stringContaining('La del accidente'),
		);

		await userEvent.type(field(), '0511');
		await leave();

		expect(field()).toHaveAccessibleDescription(
			expect.stringContaining('Fecha y hora no válidas'),
		);
	});

	test('says the messages given', async () => {
		render(
			<DateTimePicker
				aria-label={LABEL}
				messages={{ incomplete: 'Falta la hora del accidente' }}
			/>,
		);

		await userEvent.type(field(), '05112026');
		await leave();

		expect(field()).toHaveAccessibleDescription(
			expect.stringContaining('Falta la hora del accidente'),
		);
	});
});
