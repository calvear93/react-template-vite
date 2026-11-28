import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { MonthCalendar } from './MonthCalendar.tsx';

const NOVEMBER = 'noviembre de 2026';
const grid = () => screen.getByRole('grid');
const month = (name: string) => within(grid()).getByRole('button', { name });

const Controlled = () => {
	const [value, setValue] = useState('');

	return (
		<>
			<MonthCalendar onValueChange={setValue} value={value} />
			<output>{value}</output>
			<button onClick={() => setValue('2030-04')} type='button'>
				otro
			</button>
		</>
	);
};

inChile();

describe(MonthCalendar, () => {
	// hooks
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-11-05T15:00:00Z'));
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('shows the months of this year, in rows of three, named by its year', () => {
		render(<MonthCalendar />);

		expect(grid()).toHaveAccessibleName('2026');
		expect(within(grid()).getAllByRole('row')).toHaveLength(4);
		expect(within(grid()).getAllByRole('button')).toHaveLength(12);
		expect(month(NOVEMBER)).toHaveTextContent('Noviembre');
	});

	test('passes its class and its props on to its root', () => {
		render(
			<MonthCalendar
				aria-label='Período'
				className='extra'
				role='group'
			/>,
		);

		expect(screen.getByRole('group', { name: 'Período' })).toHaveClass(
			'extra',
		);
	});

	test('marks the current month, the one with the Tab stop', () => {
		render(<MonthCalendar />);

		expect(month(NOVEMBER)).toHaveAttribute('aria-current', 'date');
		expect(month(NOVEMBER)).toHaveAttribute('tabindex', '0');
		expect(month('enero de 2026')).toHaveAttribute('tabindex', '-1');
	});

	test('picks a month and tells its ISO value', async () => {
		const onValueChange = vi.fn();

		render(<MonthCalendar onValueChange={onValueChange} />);

		await userEvent.click(month('marzo de 2026'));

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2026-03');
		expect(month('marzo de 2026')).toHaveAttribute('aria-pressed', 'true');
	});

	test('opens on the month chosen, focused when asked', () => {
		render(<MonthCalendar defaultValue='2024-02' focusOnMount />);

		expect(grid()).toHaveAccessibleName('2024');
		expect(month('febrero de 2024')).toHaveFocus();
	});

	test.each([
		{ key: '{ArrowRight}', to: 'diciembre de 2026' },
		{ key: '{ArrowLeft}', to: 'octubre de 2026' },
		{ key: '{ArrowDown}', to: 'febrero de 2027' },
		{ key: '{ArrowUp}', to: 'agosto de 2026' },
		{ key: '{Home}', to: 'octubre de 2026' },
		{ key: '{End}', to: 'diciembre de 2026' },
		{ key: '{PageDown}', to: 'noviembre de 2027' },
		{ key: '{PageUp}', to: 'noviembre de 2025' },
		{ key: '{Shift>}{PageUp}{/Shift}', to: 'noviembre de 2016' },
	])('moves the focus with $key, across years', async ({ key, to }) => {
		render(<MonthCalendar />);

		month(NOVEMBER).focus();
		await userEvent.keyboard(key);

		expect(month(to)).toHaveFocus();
	});

	test('leaves other keys alone', async () => {
		render(<MonthCalendar />);

		month(NOVEMBER).focus();
		await userEvent.keyboard('a');

		expect(month(NOVEMBER)).toHaveFocus();
	});

	test('goes by year with its arrows', async () => {
		render(<MonthCalendar />);

		await userEvent.click(
			screen.getByRole('button', { name: 'Año siguiente' }),
		);

		expect(grid()).toHaveAccessibleName('2027');

		await userEvent.click(
			screen.getByRole('button', { name: 'Año anterior' }),
		);
		await userEvent.click(
			screen.getByRole('button', { name: 'Año anterior' }),
		);

		expect(grid()).toHaveAccessibleName('2025');
	});

	test('shows only the months within its limits', () => {
		render(<MonthCalendar max='2026-11' min='2026-03' />);

		expect(month('febrero de 2026')).toBeDisabled();
		expect(month('diciembre de 2026')).toBeDisabled();
		expect(
			screen.getByRole('button', { name: 'Año anterior' }),
		).toBeDisabled();
		expect(
			screen.getByRole('button', { name: 'Año siguiente' }),
		).toBeDisabled();
	});

	test('keeps the focus within its limits', async () => {
		render(<MonthCalendar max='2026-11' min='2026-03' />);

		month(NOVEMBER).focus();
		await userEvent.keyboard('{PageDown}');

		expect(month(NOVEMBER)).toHaveFocus();
	});

	test('follows the month chosen from outside to its year', async () => {
		render(<Controlled />);

		await userEvent.click(screen.getByRole('button', { name: 'otro' }));

		expect(grid()).toHaveAccessibleName('2030');
		expect(month('abril de 2030')).toHaveAttribute('aria-pressed', 'true');

		await userEvent.click(month('mayo de 2030'));

		expect(screen.getByRole('status')).toHaveTextContent('2030-05');
	});

	test('takes other texts', () => {
		render(
			<MonthCalendar
				labels={{ next: 'Siguiente', previous: undefined }}
			/>,
		);

		expect(
			screen.getByRole('button', { name: 'Siguiente' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Año anterior' }),
		).toBeInTheDocument();
	});
});
