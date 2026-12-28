import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { FilterBar } from './FilterBar.tsx';

inChile();

/**
 * Lays the bar out as a browser would (happy-dom lays nothing out): a grid of
 * `layout.columns` columns of 190 px (four to start) with a gap of 16 px, `width` px
 * wide, each field ending where its `data-right` says, and what the end holds
 * `needed` px wide. As a browser does, an end placed past the explicit columns adds
 * an implicit one, which the computed `gridTemplateColumns` lists too.
 *
 * @returns the layout, whose columns a test changes (a narrower window)
 */
const layOut = (width: number, needed: number) => {
	const original = globalThis.getComputedStyle;
	const layout = { columns: 4 };
	const tracks = (form: Element) => {
		// eslint-disable-next-line testing-library/no-node-access -- the grid as the browser lays it out
		const end = form.lastElementChild as HTMLElement | null;
		const start = Number.parseInt(end?.style.gridColumn ?? '', 10);
		const count = Math.max(layout.columns, Number.isNaN(start) ? 0 : start);

		return Array.from({ length: count }, () => '190px').join(' ');
	};
	const grid: Record<string, (form: Element) => string> = {
		gridTemplateColumns: tracks,
		columnGap: () => '16px',
		paddingInlineStart: () => '0px',
	};

	vi.spyOn(globalThis, 'getComputedStyle').mockImplementation(
		(element, pseudo) => {
			const style = original(element, pseudo);

			if (!(element instanceof HTMLFormElement)) return style;

			// the grid as laid out, the rest as it is
			return new Proxy(style, {
				get: (target, key) => {
					if (typeof key === 'string' && key in grid)
						return grid[key]?.(element);

					const value: unknown = Reflect.get(target, key);

					return typeof value === 'function'
						? value.bind(target)
						: value;
				},
			});
		},
	);
	vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
		function (this: Element) {
			if (this instanceof HTMLFormElement)
				return { left: 0, right: width, width } as DOMRect;

			const right = Number((this as HTMLElement).dataset.right ?? 0);

			return { left: 0, right, width: right } as DOMRect;
		},
	);
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(
		needed,
	);

	return layout;
};

/** The slot of the end: where the bar placed what the page gave it. */
const slot = () => {
	const button = screen.getByRole('button', { name: 'Borrar' });

	// eslint-disable-next-line testing-library/no-node-access -- its place is a style of the slot
	return button.parentElement?.parentElement as HTMLElement;
};

const fields = (rights: number[]) =>
	rights.map((right) => (
		<input
			aria-label={`Campo ${right}`}
			data-right={right}
			key={right}
			name={`f${right}`}
		/>
	));

const renderBar = (rights: number[]) => {
	const sizes = mockResizeObserver();
	const view = render(
		<FilterBar
			aria-label='Filtros'
			end={<button type='button'>Borrar</button>}
			onSubmit={vi.fn()}
		>
			{fields(rights)}
			<input name='hidden' type='hidden' />
		</FilterBar>,
	);

	act(() => sizes.resize());

	return { ...view, sizes };
};

describe('the end of a FilterBar', () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('takes the rest of the last row of fields when it fits there', () => {
		layOut(820, 40);
		renderBar([190, 396, 602, 808, 190]);

		expect(slot()).toHaveStyle({ gridColumn: '2 / -1' });
	});

	test('takes a row of its own when the last row is full, or it does not fit', () => {
		layOut(820, 40);
		const { unmount } = renderBar([190, 396, 602, 808]);

		expect(slot()).toHaveStyle({ gridColumn: '1 / -1' });

		unmount();
		vi.restoreAllMocks();
		layOut(820, 300);
		renderBar([190, 396, 602]);

		expect(slot()).toHaveStyle({ gridColumn: '1 / -1' });
	});

	test('is placed again when fields come or go', async () => {
		layOut(820, 40);
		const { rerender } = renderBar([190]);

		expect(slot()).toHaveStyle({ gridColumn: '2 / -1' });

		rerender(
			<FilterBar
				aria-label='Filtros'
				end={<button type='button'>Borrar</button>}
				onSubmit={vi.fn()}
			>
				{fields([190, 396, 602])}
			</FilterBar>,
		);

		await vi.waitFor(() =>
			expect(slot()).toHaveStyle({ gridColumn: '4 / -1' }),
		);
	});

	test('is placed again from the explicit columns when the bar narrows', () => {
		const layout = layOut(820, 40);
		const { sizes } = renderBar([190, 396, 602]);

		expect(slot()).toHaveStyle({ gridColumn: '4 / -1' });

		// narrower: three columns, the fields fill the first row; the end placed in the fourth
		// would add an implicit column and keep itself there
		layout.columns = 3;
		act(() => sizes.resize());

		expect(slot()).toHaveStyle({ gridColumn: '1 / -1' });
	});

	test('stays next to the button of the folded bar, out of the drawer', () => {
		layOut(320, 40);
		renderBar([190]);

		expect(screen.getByRole('button', { name: 'Filtros' })).toBeVisible();
		expect(slot()).toHaveStyle({ gridColumn: '' });
		expect(
			screen.getByRole('search', { name: 'Filtros' }),
		).toContainElement(slot());
	});

	test.each([
		['ghost', undefined, 40, true],
		['titled', undefined, 40, true],
		['titled', 'box', 40, false],
		['ghost', 'box', 500, false],
	] as const)(
		'after a %s group (%s) with an end of %i px, over its room: %s',
		(kind, groupVariant, needed, isOver) => {
			layOut(808, needed);
			render(
				<FilterBar
					aria-label='Filtros'
					end={<button type='button'>Borrar</button>}
					groupVariant={groupVariant}
					onSubmit={vi.fn()}
				>
					<div data-filter-group={kind} data-right={808}>
						<input aria-label='Campo' data-right={396} />
					</div>
				</FilterBar>,
			);

			expect(slot().dataset.over).toBe(isOver ? 'group' : undefined);
		},
	);

	test.each([
		[808, undefined],
		[396, 'group'],
	])(
		'measures a group by its last field in sight, not by a hidden one: ending at %i px, %s',
		(right, over) => {
			layOut(808, 40);
			render(
				<FilterBar
					aria-label='Filtros'
					end={<button type='button'>Borrar</button>}
					onSubmit={vi.fn()}
				>
					<div data-filter-group='titled' data-right={808}>
						<input aria-label='Campo' data-right={right} />
						<input name='hidden' type='hidden' />
					</div>
				</FilterBar>,
			);

			expect(slot().dataset.over).toBe(over);
		},
	);
});
