import { act, cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mockAnimations } from '../../__mocks__/animations.mock.ts';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { NavigationProgress } from './NavigationProgress.tsx';

inChile();

const bar = () =>
	screen.queryByRole('progressbar', { name: 'Cargando página' });
const now = () => Number(bar()?.getAttribute('aria-valuenow'));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe(NavigationProgress, () => {
	// hooks
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('shows nothing while idle', () => {
		render(<NavigationProgress active={false} />);

		expect(bar()).not.toBeInTheDocument();
	});

	test('shows nothing for a navigation that ends at once', async () => {
		const { rerender } = render(<NavigationProgress active />);

		await wait(100);
		rerender(<NavigationProgress active={false} />);
		await wait(1000);

		expect(bar()).not.toBeInTheDocument();
	});

	test('appears after a moment, as a bar from 0 to 100 whose end nobody knows yet', async () => {
		render(<NavigationProgress active />);

		await wait(149);

		expect(bar()).not.toBeInTheDocument();

		await wait(1);

		expect(bar()).toHaveAttribute('aria-valuemin', '0');
		expect(bar()).toHaveAttribute('aria-valuemax', '100');
		// indeterminate while it runs: its creep is drawn, not counted
		expect(bar()).not.toHaveAttribute('aria-valuenow');
		expect(bar()).toHaveAttribute('data-state', 'running');
	});

	test('creeps by itself: nothing left ticking while the navigation runs', async () => {
		render(<NavigationProgress active />);

		await wait(150);

		expect(vi.getTimerCount()).toBe(0);

		await wait(60_000);

		expect(bar()).not.toHaveAttribute('aria-valuenow');
	});

	test('completes and then fades away when the navigation ends', async () => {
		const animations = mockAnimations();
		const { rerender } = render(<NavigationProgress active />);

		await wait(1000);
		rerender(<NavigationProgress active={false} />);

		expect(now()).toBe(100);
		expect(bar()).toHaveAttribute('data-state', 'done');
		expect(bar()).toHaveAttribute('data-leaving');

		await act(() => animations.finish());

		expect(bar()).not.toBeInTheDocument();
	});

	test('starts over for the next navigation', async () => {
		const { rerender } = render(<NavigationProgress active />);

		await wait(5000);
		rerender(<NavigationProgress active={false} />);
		rerender(<NavigationProgress active />);
		await wait(150);

		expect(bar()).toHaveAttribute('data-state', 'running');
		expect(bar()).not.toHaveAttribute('aria-valuenow');
		expect(bar()).not.toHaveAttribute('data-leaving');
	});

	test('takes the name, the class and the ref given', async () => {
		const ref = createRef<HTMLDivElement>();

		render(
			<NavigationProgress
				active
				className='extra'
				label='Cargando ficha'
				ref={ref}
			/>,
		);
		await wait(150);

		const named = screen.getByRole('progressbar', {
			name: 'Cargando ficha',
		});

		expect(named).toHaveClass('extra');
		expect(ref.current).toBe(named);
	});
});
