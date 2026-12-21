import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { TileCard } from './TileCard.tsx';
import { TileCardGrid } from './TileCardGrid.tsx';

describe(TileCard, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is an item of its list that leads with its title', () => {
		render(
			<TileCardGrid aria-label='Rooms'>
				<TileCard href='/rooms/3' title='Anna Schmidt' />
				<TileCard title='John Carter' />
			</TileCardGrid>,
		);

		const list = screen.getByRole('list', { name: 'Rooms' });
		const cards = within(list).getAllByRole('listitem');

		expect(cards).toHaveLength(2);
		expect(
			within(cards[0]).getByRole('link', { name: 'Anna Schmidt' }),
		).toHaveAttribute('href', '/rooms/3');
		expect(within(cards[1]).queryByRole('link')).not.toBeInTheDocument();
	});

	test('shows its tile, state, line and action', () => {
		render(
			<TileCard
				action={<button type='button'>Close visit</button>}
				data-testid='card'
				description='Trauma follow-up'
				status={<span>In progress</span>}
				tile={{ label: 'Room', value: '3' }}
				title='Anna Schmidt'
			/>,
		);

		const card = screen.getByTestId('card');

		expect(card).toHaveTextContent('Room3');
		expect(card).toHaveTextContent('In progress');
		expect(card).toHaveTextContent('Trauma follow-up');
		expect(
			screen.getByRole('button', { name: 'Close visit' }),
		).toBeInTheDocument();
	});

	test('lists its data, label then value, without the ones not given', () => {
		render(
			<TileCard
				meta={[
					{ label: 'Start', value: '09:15' },
					false,
					{ label: 'Clinician', value: 'J. Rojas' },
				]}
				title='Anna Schmidt'
			/>,
		);

		expect(
			screen.getAllByRole('term').map((term) => term.textContent),
		).toStrictEqual(['Start', 'Clinician']);
		expect(
			screen.getAllByRole('definition').map((value) => value.textContent),
		).toStrictEqual(['09:15', 'J. Rojas']);
	});

	test('leads with a button when it is given what to do', async () => {
		const onClick = vi.fn<() => void>();

		render(<TileCard onClick={onClick} title='Room 2' />);

		await userEvent.click(screen.getByRole('button', { name: 'Room 2' }));

		expect(onClick).toHaveBeenCalledOnce();
	});

	test('alone and without a link it leads nowhere and is no item of a list', () => {
		render(
			<TileCard
				className='extra'
				data-testid='card'
				tile={{ long: true, value: '09:15' }}
				title='Room 2'
				tone='success'
			/>,
		);

		expect(screen.queryByRole('link')).not.toBeInTheDocument();
		expect(screen.queryByRole('button')).not.toBeInTheDocument();
		expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
		expect(screen.queryByRole('term')).not.toBeInTheDocument();
		expect(screen.getByTestId('card')).toHaveClass('extra');
	});

	test('keeps the class given to the grid along with its own', () => {
		render(<TileCardGrid className='extra' data-testid='grid' />);

		expect(screen.getByTestId('grid')).toHaveClass('extra');
	});
});
