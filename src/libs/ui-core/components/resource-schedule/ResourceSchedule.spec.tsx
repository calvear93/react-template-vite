import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { ResourceSchedule, type ScheduleBlock } from './ResourceSchedule.tsx';

inChile();

const DAY = '2026-12-07';
const LABEL = 'Pabellones del 7 de diciembre';
const SPOKEN = 'lunes, 7 de diciembre de 2026';
// 10:30 in Chile, summer time (UTC-3)
const NOW = Date.parse('2026-12-07T13:30:00Z');
const FIRST = 'Pabellón 1';
const RESOURCES = [
	{ id: 'p1', detail: 'Piso 2', label: FIRST },
	{ id: 'p2', label: 'Pabellón 2' },
];
const CATEGORIES = [
	{ id: 'trauma', label: 'Traumatología' },
	{
		id: 'general',
		color: 'var(--ui-color-info-strong)',
		label: 'Cirugía general',
	},
];
const BLOCKS: ScheduleBlock[] = [
	{
		id: 'c1',
		resourceId: 'p1',
		category: 'trauma',
		date: DAY,
		detail: 'Dr. Rojas',
		end: '10:00',
		start: '08:30',
		title: 'Osteosíntesis de radio',
	},
	{
		id: 'c2',
		resourceId: 'p1',
		category: 'general',
		date: DAY,
		end: '11:00',
		start: '09:30',
		title: 'Colecistectomía',
	},
	{
		id: 'c3',
		resourceId: 'p2',
		date: DAY,
		end: '13:00',
		start: '12:00',
		title: 'Aseo terminal',
	},
	{
		id: 'c4',
		resourceId: 'p2',
		date: '2026-12-09',
		end: '10:00',
		start: '09:00',
		title: 'Artroscopía de rodilla',
	},
];

const column = (resource: string, day = SPOKEN) =>
	screen.getByRole('list', { name: `${resource}, ${day}` });

describe(ResourceSchedule, () => {
	const renderSchedule = (props = {}) =>
		render(
			<ResourceSchedule
				blocks={BLOCKS}
				categories={CATEGORIES}
				date={DAY}
				end='14:00'
				label={LABEL}
				now={NOW}
				resources={RESOURCES}
				start='08:00'
				{...props}
			/>,
		);

	// hooks
	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('is a region with a list per resource, its blocks in the order they start', () => {
		renderSchedule();

		expect(screen.getByRole('region', { name: LABEL })).toBeInTheDocument();
		expect(
			within(column(FIRST))
				.getAllByRole('button')
				.map((block) => block.textContent),
		).toStrictEqual([
			'08:30 – 10:00Osteosíntesis de radioDr. Rojas, Traumatología',
			'09:30 – 11:00Colecistectomía, Cirugía general',
		]);
		expect(
			within(column('Pabellón 2')).getAllByRole('button'),
		).toHaveLength(1);
	});

	test('places each block by its times, overlapping ones side by side', () => {
		renderSchedule();

		const [first, second] = within(column(FIRST)).getAllByRole('listitem');

		// 08:30 of 08:00 to 14:00
		expect(
			Number.parseFloat(first.style.getPropertyValue('--ui-block-top')),
		).toBeCloseTo(8.33);
		expect(first.style.getPropertyValue('--ui-block-height')).toBe('25%');
		expect(first).toHaveAttribute('data-lanes', '2');
		expect(second).toHaveAttribute('data-lane', '1');
	});

	test('names the categories in a legend, each block in its colour', () => {
		renderSchedule();

		const legend = screen.getByRole('list', { name: 'Categorías' });

		expect(
			within(legend)
				.getAllByRole('listitem')
				.map((item) => item.textContent),
		).toStrictEqual(['Traumatología', 'Cirugía general']);
		expect(
			within(column(FIRST))
				.getAllByRole('listitem')[1]
				.style.getPropertyValue('--ui-block-color'),
		).toBe('var(--ui-color-info-strong)');
	});

	test('draws the line of now on today, and the time on the axis', () => {
		const { container } = renderSchedule();

		expect(container).toHaveTextContent('10:30');
		expect(screen.getAllByText('10:30')[0]).toHaveStyle({
			insetBlockStart: '41.66666666666667%',
		});
	});

	test('opens a block with a press', () => {
		const onBlockOpen = vi.fn();

		renderSchedule({ onBlockOpen });
		fireEvent.click(
			screen.getByRole('button', { name: /Colecistectomía/u }),
		);

		expect(onBlockOpen).toHaveBeenCalledWith(BLOCKS[1]);
	});

	test('shows a block whole in its card when the keyboard reaches it', () => {
		renderSchedule();

		act(() =>
			screen.getByRole('button', { name: /Osteosíntesis/u }).focus(),
		);

		expect(screen.getByText(`Pabellón 1, ${SPOKEN}`)).toBeInTheDocument();
	});

	test('shows a block whole in its card with a tap, which opens it too; a mouse press only opens it', () => {
		const onBlockOpen = vi.fn();

		renderSchedule({ onBlockOpen });

		const block = screen.getByRole('button', { name: /Osteosíntesis/u });

		fireEvent.pointerDown(block, { pointerType: 'mouse' });
		fireEvent.click(block);

		expect(
			screen.queryByText(`Pabellón 1, ${SPOKEN}`),
		).not.toBeInTheDocument();

		fireEvent.pointerDown(block, { pointerType: 'touch' });
		fireEvent.click(block);

		expect(screen.getByText(`Pabellón 1, ${SPOKEN}`)).toBeInTheDocument();
		expect(onBlockOpen).toHaveBeenCalledTimes(2);

		// a second tap puts it away
		fireEvent.pointerDown(block, { pointerType: 'touch' });
		fireEvent.click(block);

		expect(
			screen.queryByText(`Pabellón 1, ${SPOKEN}`),
		).not.toBeInTheDocument();
	});

	test.each([
		{ props: { resources: [] }, without: 'resources' },
		{ props: { blocks: [] }, without: 'blocks' },
		// its only block is on another day
		{ props: { blocks: [BLOCKS[3]] }, without: 'a block in the day shown' },
	])(
		'shows what it is given instead of an empty grid, without $without',
		({ props }) => {
			renderSchedule({ ...props, empty: <p>Sin cirugías este día</p> });

			expect(
				screen.getByRole('region', { name: LABEL }),
			).toHaveTextContent('Sin cirugías este día');
			expect(screen.queryByRole('list')).not.toBeInTheDocument();
		},
	);

	test('keeps its grid, empty or not, when it is given nothing to show instead', () => {
		renderSchedule({ blocks: [] });

		expect(column(FIRST)).toBeInTheDocument();

		cleanup();
		renderSchedule({ empty: <p>Sin cirugías este día</p> });

		expect(column(FIRST)).toBeInTheDocument();
		expect(
			screen.queryByText('Sin cirugías este día'),
		).not.toBeInTheDocument();
	});

	test('shows the card given instead', () => {
		renderSchedule({
			blocks: [{ ...BLOCKS[2], card: <p>Sala lista a las 13:15</p> }],
		});

		act(() => screen.getByRole('button', { name: /Aseo/u }).focus());

		expect(screen.getByText('Sala lista a las 13:15')).toBeInTheDocument();
	});

	test('shows the week of the day, from Monday, each day with its resources', () => {
		renderSchedule({ date: '2026-12-09', days: 5, view: 'week' });

		expect(
			within(
				column('Pabellón 2', 'miércoles, 9 de diciembre de 2026'),
			).getByRole('button'),
		).toHaveTextContent('Artroscopía de rodilla');
		// 5 days × 2 resources, and the legend
		expect(screen.getAllByRole('list')).toHaveLength(11);
		expect(screen.getByText('lun 7')).toBeInTheDocument();
	});

	test('has no line of now on another day, and no legend without categories', () => {
		const { container } = renderSchedule({
			categories: undefined,
			date: '2026-12-08',
		});

		expect(container).not.toHaveTextContent('10:30');
		expect(
			screen.queryByRole('list', { name: 'Categorías' }),
		).not.toBeInTheDocument();
	});

	test('moves the line of now with the clock, every minute', () => {
		vi.useFakeTimers({ now: NOW });
		const { container } = renderSchedule({ now: undefined });

		expect(container).toHaveTextContent('10:30');

		act(() => {
			vi.advanceTimersByTime(60_000);
		});

		expect(container).toHaveTextContent('10:31');
	});

	test('takes the texts given and passes its class and ref', () => {
		const ref = createRef<HTMLElement>();

		renderSchedule({
			className: 'extra',
			labels: { legend: 'Especialidades', time: undefined },
			ref,
		});

		expect(
			screen.getByRole('list', { name: 'Especialidades' }),
		).toBeInTheDocument();
		expect(screen.getByRole('region')).toHaveClass('extra');
		expect(ref.current).toBe(screen.getByRole('region'));
	});
});
