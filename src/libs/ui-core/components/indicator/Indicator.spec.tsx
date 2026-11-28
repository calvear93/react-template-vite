import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Indicator } from './Indicator.tsx';

inChile();

const INBOX = 'Bandeja';

const indicator = () => screen.getByTestId('indicator');

describe(Indicator, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('draws the count over its child and says what it means', () => {
		render(
			<Indicator count={3} data-testid='indicator' label='3 pendientes'>
				<button type='button'>{INBOX}</button>
			</Indicator>,
		);

		expect(screen.getByRole('button', { name: INBOX })).toBeVisible();
		expect(indicator()).toHaveAttribute('data-indicator', 'count');
		// the figure is drawn for the eye; its meaning is the label
		expect(screen.getByText('3')).toHaveAttribute('aria-hidden', 'true');
		expect(screen.getByText('3 pendientes')).toBeInTheDocument();
	});

	test.each([
		{ count: 99, max: undefined, shows: '99' },
		{ count: 100, max: undefined, shows: '99+' },
		{ count: 12, max: 9, shows: '9+' },
		{ count: 1500, max: 5000, shows: '1.500' },
	])('shows $shows for $count up to $max', ({ count, max, shows }) => {
		render(
			<Indicator count={count} label='Avisos' max={max}>
				<span>{INBOX}</span>
			</Indicator>,
		);

		expect(screen.getByText(shows)).toBeInTheDocument();
	});

	test('is a dot without a count', () => {
		render(
			<Indicator data-testid='indicator' label='Hay novedades'>
				<span>Novedades</span>
			</Indicator>,
		);

		expect(indicator()).toHaveAttribute('data-indicator', 'dot');
		expect(indicator()).toHaveTextContent(/^NovedadesHay novedades$/u);
	});

	test('draws nothing at zero, unless showZero', () => {
		const { rerender } = render(
			<Indicator count={0} data-testid='indicator' label='Sin pendientes'>
				<span>{INBOX}</span>
			</Indicator>,
		);

		expect(indicator()).not.toHaveAttribute('data-indicator');
		expect(indicator()).toHaveTextContent(/^Bandeja$/u);

		rerender(
			<Indicator
				count={0}
				data-testid='indicator'
				label='Sin pendientes'
				showZero
			>
				<span>{INBOX}</span>
			</Indicator>,
		);

		expect(screen.getByText('0')).toBeInTheDocument();
		expect(screen.getByText('Sin pendientes')).toBeInTheDocument();
	});

	test('draws nothing when disabled', () => {
		render(
			<Indicator
				count={4}
				data-testid='indicator'
				disabled
				label='4 pendientes'
			>
				<span>{INBOX}</span>
			</Indicator>,
		);

		expect(indicator()).not.toHaveAttribute('data-indicator');
		expect(indicator()).toHaveTextContent(/^Bandeja$/u);
	});

	test.each([
		['top-end', 'primary'],
		['top-start', 'danger'],
		['bottom-end', 'success'],
		['bottom-start', 'warning'],
		['top-end', 'info'],
		['top-end', 'neutral'],
	] as const)('sits at %s in the tone %s', (position, tone) => {
		render(
			<Indicator
				count={2}
				data-testid='indicator'
				label='2 pendientes'
				position={position}
				tone={tone}
			>
				<span>{INBOX}</span>
			</Indicator>,
		);

		expect(indicator()).toHaveAttribute('data-position', position);
		expect(screen.getByText('2')).toBeInTheDocument();
	});

	test('passes its class and ref to the root', () => {
		const ref = createRef<HTMLSpanElement>();

		render(
			<Indicator
				className='extra'
				count={1}
				data-testid='indicator'
				label='1 pendiente'
				ref={ref}
			>
				<span>{INBOX}</span>
			</Indicator>,
		);

		expect(indicator()).toHaveClass('extra');
		expect(ref.current).toBe(indicator());
	});
});
