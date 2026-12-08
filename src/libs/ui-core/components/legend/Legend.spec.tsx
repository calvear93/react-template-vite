import { cleanup, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { chartColor, Legend } from './Legend.tsx';

inChile();

const ITEMS = [
	{ label: 'Abiertas', value: '120' },
	{ color: 'var(--ui-color-danger-line)', label: 'Vencidas', value: '8' },
	{ label: 'Cerradas' },
];

const colorOf = (item: HTMLElement) =>
	item.style.getPropertyValue('--ui-legend-color');

describe(Legend, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a list named by its label, an item per entry', () => {
		render(<Legend items={ITEMS} label='Estados de las denuncias' />);

		const list = screen.getByRole('list', {
			name: 'Estados de las denuncias',
		});

		expect(within(list).getAllByRole('listitem')).toHaveLength(3);
		expect(within(list).getByText('Abiertas')).toBeInTheDocument();
		expect(within(list).getByText('120')).toBeInTheDocument();
	});

	test('paints each swatch with its colour, or the chart palette in its place', () => {
		render(<Legend items={ITEMS} label='Estados' />);

		const items = screen.getAllByRole('listitem');

		expect(colorOf(items[0])).toBe('var(--ui-chart-1)');
		expect(colorOf(items[1])).toBe('var(--ui-color-danger-line)');
		expect(colorOf(items[2])).toBe('var(--ui-chart-3)');
		// the swatch is for the eye: the item reads its name alone
		expect(items[0]).toHaveTextContent(/^Abiertas120$/u);
	});

	test('wraps the palette after its sixth colour', () => {
		render(
			<Legend
				items={Array.from({ length: 7 }, (_, index) => ({
					label: `Serie ${index + 1}`,
				}))}
				label='Series'
			/>,
		);

		expect(colorOf(screen.getAllByRole('listitem')[6])).toBe(
			'var(--ui-chart-1)',
		);
		expect(chartColor(11)).toBe('var(--ui-chart-6)');
	});

	test('lies horizontal by default and stacks when vertical', () => {
		render(
			<>
				<Legend data-testid='row' items={ITEMS} label='Fila' />
				<Legend
					data-testid='column'
					items={ITEMS}
					label='Columna'
					orientation='vertical'
				/>
			</>,
		);

		expect(screen.getByTestId('row')).toHaveAttribute(
			'data-orientation',
			'horizontal',
		);
		expect(screen.getByTestId('column')).toHaveAttribute(
			'data-orientation',
			'vertical',
		);
	});

	test('draws a line instead of a square with shape line', () => {
		render(
			<Legend
				items={[{ label: 'Meta', shape: 'line' }, { label: 'Real' }]}
				label='Referencias'
			/>,
		);

		const [goal, actual] = screen.getAllByRole('listitem');

		expect(goal).toHaveAttribute('data-shape', 'line');
		expect(actual).toHaveAttribute('data-shape', 'square');
	});

	test('passes its class and ref to the list', () => {
		const ref = createRef<HTMLUListElement>();

		render(
			<Legend
				className='extra'
				items={ITEMS}
				label='Estados'
				ref={ref}
			/>,
		);

		expect(screen.getByRole('list')).toHaveClass('extra');
		expect(ref.current).toBe(screen.getByRole('list'));
	});
});
