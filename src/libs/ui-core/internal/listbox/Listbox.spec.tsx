import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { Listbox } from './Listbox.tsx';

// an option asks whether it is disabled each time it is drawn, and at no other moment: what
// was asked tells the options drawn, whatever the React Compiler keeps of each of them
const asked: string[] = [];

const OPTIONS = Array.from({ length: 30 }, (_, index) => ({
	label: `Comuna ${index}`,
	value: `c${index}`,
	get disabled() {
		asked.push(`Comuna ${index}`);

		return false;
	},
}));

const drawn = () => [...new Set(asked)];

const forget = () => {
	asked.length = 0;
};

afterEach(() => {
	cleanup();
	forget();
});

describe(Listbox, () => {
	test('draws every option, the one the keys are on and the selected ones marked', () => {
		render(
			<Listbox
				active={1}
				aria-label='Comunas'
				id='list'
				items={OPTIONS}
				values={['c2']}
			/>,
		);

		const options = screen.getAllByRole('option');

		expect(options).toHaveLength(30);
		expect(options[1]).toHaveAttribute('data-active');
		expect(options[1]).toHaveAttribute('id', 'list-1');
		expect(options[2]).toHaveAttribute('aria-selected', 'true');
		expect(options[1]).toHaveAttribute('aria-selected', 'false');
	});

	test('draws again only the two options the keys move between', () => {
		const { rerender } = render(
			<Listbox active={3} id='list' items={OPTIONS} values={[]} />,
		);

		expect(drawn()).toHaveLength(30);

		forget();
		rerender(<Listbox active={4} id='list' items={OPTIONS} values={[]} />);

		expect(drawn()).toStrictEqual(['Comuna 3', 'Comuna 4']);
		expect(screen.getAllByRole('option')[4]).toHaveAttribute('data-active');
		expect(screen.getAllByRole('option')[3]).not.toHaveAttribute(
			'data-active',
		);
	});

	test('draws again only the option whose selection changes', () => {
		const { rerender } = render(
			<Listbox
				active={-1}
				id='list'
				items={OPTIONS}
				multiple
				values={['c1']}
			/>,
		);

		forget();
		rerender(
			<Listbox
				active={-1}
				id='list'
				items={OPTIONS}
				multiple
				values={['c1', 'c7']}
			/>,
		);

		expect(drawn()).toStrictEqual(['Comuna 7']);
		expect(screen.getAllByRole('option')[7]).toHaveAttribute(
			'aria-selected',
			'true',
		);
	});

	test('draws every option again when what is searched changes', () => {
		const { rerender } = render(
			<Listbox active={0} id='list' items={OPTIONS} values={[]} />,
		);

		forget();
		rerender(
			<Listbox
				active={0}
				id='list'
				items={OPTIONS}
				query='comuna 2'
				values={[]}
			/>,
		);

		expect(drawn()).toHaveLength(30);
		expect(
			within(screen.getAllByRole('option')[2] as HTMLElement).getByText(
				'Comuna',
				{ selector: 'mark' },
			),
		).toBeInTheDocument();
	});

	describe('a long list', () => {
		const LONG = Array.from({ length: 500 }, (_, index) => ({
			label: `Opción ${index}`,
			value: `o${index}`,
		}));
		const GROUPED = [
			{ label: 'Norte', options: LONG.slice(0, 250) },
			{ label: 'Sur', options: LONG.slice(250) },
		];

		test('draws only its first options, each one saying its place in the list', () => {
			render(<Listbox active={-1} id='list' items={LONG} values={[]} />);

			const options = screen.getAllByRole('option');

			expect(options.length).toBeLessThan(60);
			expect(options[0]).toHaveAttribute('aria-posinset', '1');
			expect(options[0]).toHaveAttribute('aria-setsize', '500');
		});

		test('always draws the option the keys are on, wherever it is', () => {
			render(<Listbox active={480} id='list' items={LONG} values={[]} />);

			const active = screen.getByRole('option', { name: 'Opción 480' });

			expect(active).toHaveAttribute('id', 'list-480');
			expect(active).toHaveAttribute('data-active');
			expect(active).toHaveAttribute('aria-posinset', '481');
		});

		test('names the group of each option drawn, its place counted in the group', () => {
			render(
				<Listbox active={300} id='list' items={GROUPED} values={[]} />,
			);

			const south = screen.getByRole('group', { name: 'Sur' });
			const active = within(south).getByRole('option', {
				name: 'Opción 300',
			});

			expect(
				screen.getByRole('group', { name: 'Norte' }),
			).toBeInTheDocument();
			expect(active).toHaveAttribute('aria-posinset', '51');
			expect(active).toHaveAttribute('aria-setsize', '250');
		});
	});

	test('draws a list of up to a hundred options whole, without places', () => {
		render(
			<Listbox
				active={-1}
				id='list'
				items={Array.from({ length: 100 }, (_, index) => ({
					label: `Opción ${index}`,
					value: `o${index}`,
				}))}
				values={[]}
			/>,
		);

		expect(screen.getAllByRole('option')).toHaveLength(100);
		expect(screen.getAllByRole('option')[0]).not.toHaveAttribute(
			'aria-setsize',
		);
	});
});
