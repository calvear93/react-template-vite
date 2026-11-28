import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	test,
	vi,
} from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Dialog } from '../dialog/Dialog.tsx';
import { HoverCard, type HoverCardProps } from './HoverCard.tsx';

inChile();

const NAME = 'Ana Pérez Soto';
const DETAILS = 'aria-details';

const link = () => screen.getByRole('link', { name: NAME });
const card = () => screen.queryByText('Operaria de bodega');
const pass = (time: number) => {
	act(() => {
		vi.advanceTimersByTime(time);
	});
};

const renderCard = (props: Partial<HoverCardProps> = {}) =>
	render(
		<>
			<HoverCard
				content={
					<>
						<p>Operaria de bodega</p>
						<a href='/workers/7/history'>Ver historial</a>
					</>
				}
				{...props}
			>
				<a href='/workers/7'>{NAME}</a>
			</HoverCard>
			<button type='button'>Otro</button>
		</>,
	);

describe(HoverCard, () => {
	// hooks
	beforeAll(() => {
		// the waits of the card are the test's
		vi.useFakeTimers({ shouldAdvanceTime: true });
	});

	afterEach(cleanup);

	afterAll(() => {
		vi.useRealTimers();
	});

	// tests
	test('shows only its link until it is asked for', () => {
		renderCard();

		expect(link()).toBeInTheDocument();
		expect(link()).not.toHaveAttribute(DETAILS);
		expect(card()).not.toBeInTheDocument();
	});

	test('opens once the pointer has rested on the link, and points to it', async () => {
		renderCard();

		await userEvent.hover(link());
		pass(400);

		expect(card()).not.toBeInTheDocument();

		pass(100);

		expect(card()).toBeInTheDocument();
		expect(link()).toHaveAttribute(
			DETAILS,
			screen.getByText('Operaria de bodega').parentElement?.id,
		);
	});

	test('goes a moment after the pointer leaves, unless it comes back', async () => {
		renderCard({ closeDelay: 200, openDelay: 0 });

		await userEvent.hover(link());
		pass(0);
		await userEvent.unhover(link());
		pass(100);
		// the pointer crosses the gap and reaches the card
		await userEvent.hover(screen.getByText('Operaria de bodega'));
		pass(300);

		expect(card()).toBeInTheDocument();

		await userEvent.unhover(screen.getByText('Operaria de bodega'));
		pass(200);

		expect(card()).not.toBeInTheDocument();
	});

	test('opens at once with the keyboard, and keeps while the focus is in it', async () => {
		renderCard();

		await userEvent.tab();

		expect(link()).toHaveFocus();
		expect(card()).toBeInTheDocument();

		// the card follows the link in the order of Tab
		await userEvent.tab();

		expect(
			screen.getByRole('link', { name: 'Ver historial' }),
		).toHaveFocus();
		expect(card()).toBeInTheDocument();

		await userEvent.tab();

		expect(card()).not.toBeInTheDocument();
	});

	test('stays open by the keyboard when the pointer passes by', async () => {
		renderCard({ closeDelay: 0 });

		await userEvent.tab();
		await userEvent.hover(link());
		await userEvent.unhover(link());
		pass(500);

		expect(card()).toBeInTheDocument();
	});

	test('does not open for the focus a press gives', async () => {
		renderCard({ openDelay: 10_000 });

		await userEvent.click(link());

		expect(link()).toHaveFocus();
		expect(card()).not.toBeInTheDocument();
	});

	test('closes with Escape and brings the focus back to the link', async () => {
		renderCard();

		await userEvent.tab();
		await userEvent.tab();
		await userEvent.keyboard('{Escape}');

		expect(card()).not.toBeInTheDocument();
		expect(link()).toHaveFocus();
	});

	test('takes the Escape for itself, not for the dialog it is in', async () => {
		const onOpenChange = vi.fn();

		render(
			<Dialog onOpenChange={onOpenChange} open title='Trabajador'>
				<HoverCard content='Operaria de bodega'>
					<a href='/workers/7'>{NAME}</a>
				</HoverCard>
			</Dialog>,
		);

		act(() => link().focus());

		expect(card()).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');

		expect(card()).not.toBeInTheDocument();
		expect(onOpenChange).not.toHaveBeenCalled();

		await userEvent.keyboard('{Escape}');

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});

	test('opens for nothing while disabled', async () => {
		renderCard({ disabled: true, openDelay: 0 });

		await userEvent.tab();
		await userEvent.hover(link());
		pass(10);

		expect(card()).not.toBeInTheDocument();
		expect(link()).not.toHaveAttribute(DETAILS);
	});

	test('forgets its wait when it leaves the page', async () => {
		const { unmount } = renderCard();

		await userEvent.hover(link());
		unmount();

		expect(() => pass(1000)).not.toThrow();
	});
});
