import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { YearCalendar } from './YearCalendar.tsx';

const grid = () => screen.getByRole('grid');
const year = (name: string) => within(grid()).getByRole('button', { name });
const DECADE = /^2020\D+2029$/u;

inChile();

describe(YearCalendar, () => {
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
	test('shows the years of this decade, named by it, the current one marked', () => {
		render(<YearCalendar />);

		expect(grid()).toHaveAccessibleName(DECADE);
		expect(within(grid()).getAllByRole('button')).toHaveLength(10);
		expect(within(grid()).getAllByRole('row')).toHaveLength(4);
		expect(year('2026')).toHaveAttribute('aria-current', 'date');
		expect(year('2026')).toHaveAttribute('tabindex', '0');
	});

	test('picks a year', async () => {
		const onValueChange = vi.fn();

		render(<YearCalendar onValueChange={onValueChange} />);

		await userEvent.click(year('2023'));

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('2023');
		expect(year('2023')).toHaveAttribute('aria-pressed', 'true');
	});

	test('opens on the year chosen, focused when asked', () => {
		render(<YearCalendar defaultValue='1998' focusOnMount />);

		expect(grid()).toHaveAccessibleName(/^1990\D+1999$/u);
		expect(year('1998')).toHaveFocus();
	});

	test.each([
		{ key: '{ArrowRight}', to: '2027' },
		{ key: '{ArrowDown}', to: '2029' },
		{ key: '{ArrowUp}', to: '2023' },
		{ key: '{Home}', to: '2026' },
		{ key: '{End}', to: '2028' },
		{ key: '{PageDown}', to: '2036' },
		{ key: '{PageUp}', to: '2016' },
	])('moves the focus with $key, across decades', async ({ key, to }) => {
		render(<YearCalendar max='2040' />);

		year('2026').focus();
		await userEvent.keyboard(key);

		expect(year(to)).toHaveFocus();
	});

	test('ends the last row at its last year', async () => {
		render(<YearCalendar defaultValue='2029' />);

		year('2029').focus();
		await userEvent.keyboard('{End}');

		expect(year('2029')).toHaveFocus();
	});

	test('goes by decade with its arrows, within its limits', async () => {
		render(<YearCalendar max='2035' min='2011' />);

		await userEvent.click(
			screen.getByRole('button', { name: 'Década siguiente' }),
		);

		expect(grid()).toHaveAccessibleName(/^2030\D+2039$/u);
		expect(year('2036')).toBeDisabled();
		expect(
			screen.getByRole('button', { name: 'Década siguiente' }),
		).toBeDisabled();

		await userEvent.click(
			screen.getByRole('button', { name: 'Década anterior' }),
		);
		await userEvent.click(
			screen.getByRole('button', { name: 'Década anterior' }),
		);

		expect(year('2010')).toBeDisabled();
		expect(
			screen.getByRole('button', { name: 'Década anterior' }),
		).toBeDisabled();
	});

	test('follows a year chosen from outside', () => {
		const { rerender } = render(<YearCalendar value='' />);

		rerender(<YearCalendar value='2001' />);

		expect(grid()).toHaveAccessibleName(/^2000\D+2009$/u);
		expect(year('2001')).toHaveAttribute('aria-pressed', 'true');
	});

	test('takes other texts', () => {
		render(<YearCalendar labels={{ previous: 'Antes' }} />);

		expect(
			screen.getByRole('button', { name: 'Antes' }),
		).toBeInTheDocument();
	});
});
