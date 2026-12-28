import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { hintOf } from '../../__mocks__/hint.mock.ts';
import { BadgeList } from './BadgeList.tsx';

const list = () => screen.getByTestId('list');

describe(BadgeList, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('shows each text, without the ones that are not there', () => {
		render(
			<BadgeList
				className='extra'
				data-testid='list'
				items={['kit', '', null, undefined, 'care', 'kit']}
			/>,
		);

		expect(screen.getAllByText('kit')).toHaveLength(2);
		expect(list()).toHaveTextContent(/^kitcarekit$/u);
		expect(list()).toHaveClass('extra');
	});

	test('names what is past the limit in the hint of one badge, also for a reader', () => {
		render(<BadgeList items={['A', 'B', 'C', 'D']} max={2} />);

		const more = screen.getByText('+2');

		expect(more).toHaveAttribute('tabindex', '0');
		expect(more).toHaveAccessibleDescription('C and D');
		expect(hintOf(more)).toBe('C and D');
		expect(screen.queryByText('C')).not.toBeInTheDocument();
	});

	test('has no badge of the rest when all fit', () => {
		render(<BadgeList items={['A', 'B']} max={2} />);

		expect(screen.queryByText(/^\+/u)).not.toBeInTheDocument();
	});

	test.each([{ items: [] }, { items: [''] }, { items: undefined }])(
		'says that there is none: $items',
		({ items }) => {
			const { container } = render(<BadgeList items={items} />);

			expect(container).toHaveTextContent('—');
		},
	);

	test('says it in the words given', () => {
		const { container } = render(<BadgeList empty='No roles' items={[]} />);

		expect(container).toHaveTextContent('No roles');
	});
});
