import { act, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockRect } from '../../__mocks__/rect.mock.ts';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { dismissToast } from '../toast/toast.store.ts';
import {
	focus,
	type Key,
	press,
	renderGrid,
} from './editable-grid.fixture.tsx';
import { type EditableGridInputRow } from './EditableGrid.tsx';

/** The height of a row and of the head, as measured in the specs. */
const ROW = 40;

const CODE = 'Código';
const QUANTITY = 'Cantidad';

const many = (count: number): EditableGridInputRow<Key>[] =>
	Array.from({ length: count }, (_, index) => ({
		code: String(1000 + index),
		quantity: 1,
	}));

/** A long grid: ten rows in sight under its head once `sizes()` lays it out. */
const laidOut = (count = 300) => {
	const observer = mockResizeObserver();
	const view = renderGrid({ defaultRows: many(count), maxRows: 1000 });
	const { frame } = view;

	return {
		...view,
		observer,
		/** Scrolls to a row, counted from 0. */
		scrollTo: (row: number) => {
			frame.scrollTop = row * ROW;
			fireEvent.scroll(frame);
		},
		/** Gives the grid its sizes, as a browser would measure them. */
		sizes: (width = 900) => {
			const box = { height: ROW, left: 10, top: 0, width };

			mockRect(frame, { ...box, height: ROW * 11 });
			mockRect(view.head, box);
			mockRect(view.row(1) as HTMLElement, box);
			Object.defineProperties(frame, {
				clientHeight: { configurable: true, value: ROW * 11 },
				clientWidth: { configurable: true, value: width },
			});
			act(() => {
				observer.resize();
			});
		},
	};
};

const nextFrame = () => {
	act(() => {
		vi.advanceTimersToNextFrame();
	});
};

inChile();

describe('EditableGrid rows in the page', () => {
	// hooks
	afterEach(() => {
		cleanup();
		dismissToast();
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	// tests
	test('draws a grid of up to a hundred rows whole', () => {
		const { gaps, rows } = renderGrid({ defaultRows: many(99) });

		expect(rows()).toHaveLength(100);
		expect(gaps()).toStrictEqual([]);
	});

	test('draws only its first rows while a long grid has no size, and says how many it has', () => {
		const { drawn, gaps, table } = laidOut();

		expect(drawn()).toHaveLength(60);
		expect(table).toHaveAttribute('aria-rowcount', '302');
		// the room of the 241 rows that are not in the page
		expect(gaps()).toStrictEqual(['9881px']);
	});

	test('draws the rows in sight and a few more once it is measured', () => {
		const { drawn, gaps, row, scrollTo, sizes } = laidOut();

		sizes();

		const first = row(1);

		expect(drawn()).toStrictEqual(
			Array.from({ length: 24 }, (_, index) => index + 1),
		);
		expect(gaps()).toStrictEqual([`${277 * ROW}px`]);

		// a scroll among the rows it has draws nothing again
		scrollTo(3);

		expect(row(1)).toBe(first);
	});

	test('draws other rows when the scroll reaches them, each saying which one it is', () => {
		const { drawn, gaps, row, scrollTo, sizes } = laidOut();

		sizes();
		scrollTo(100);

		expect(drawn()[0]).toBe(89);
		expect(drawn().at(-1)).toBe(120);
		expect(gaps()).toStrictEqual([`${88 * ROW}px`, `${181 * ROW}px`]);
		expect(row(100)).toHaveAttribute('aria-rowindex', '101');
	});

	test('keeps the row with the focus in the page wherever the scroll is, with its neighbours', () => {
		const { cell, drawn, scrollTo, sizes } = laidOut();

		sizes();
		focus(cell(5, CODE));
		scrollTo(200);

		expect(cell(5, CODE)).toHaveFocus();
		expect(drawn().slice(0, 4)).toStrictEqual([4, 5, 6, 193]);

		// what is typed still goes to it, and Enter reaches the next row
		fireEvent.input(cell(5, CODE), { target: { value: 'X' } });
		press(cell(5, CODE), 'Enter');

		expect(cell(5, CODE)).toHaveValue('X');
		expect(cell(6, CODE)).toHaveFocus();
		expect(drawn().slice(0, 4)).toStrictEqual([5, 6, 7, 193]);
	});

	test('keeps both ends of a selection in the page', () => {
		const { cell, drawn, scrollTo, sizes } = laidOut();

		sizes();
		focus(cell(2, CODE));
		scrollTo(200);
		fireEvent.mouseDown(cell(200, CODE), { button: 0, shiftKey: true });
		scrollTo(100);

		expect(drawn()).toStrictEqual(expect.arrayContaining([2, 100, 200]));
	});

	test('brings the cell an arrow took the selection to into sight, and the one that takes the focus', () => {
		const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
		const { cell, sizes, td } = laidOut();

		sizes();
		focus(cell(1, QUANTITY));
		press(cell(1, QUANTITY), 'ArrowDown', { shiftKey: true });

		expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
			block: 'nearest',
			inline: 'nearest',
		});
		expect(scrollIntoView.mock.contexts[0]).toBe(td(cell(2, QUANTITY)));

		press(cell(1, QUANTITY), 'Enter');

		expect(scrollIntoView.mock.contexts[1]).toBe(td(cell(2, QUANTITY)));
	});

	test('places the fill handle at the corner of the selection, from the rows and their height', () => {
		const { cell, handle, headOf, sizes } = laidOut();

		// not laid out: no handle
		focus(cell(2, CODE));

		expect(handle()).not.toBeVisible();

		mockRect(headOf('code'), {
			height: ROW,
			left: 210,
			top: 0,
			width: 150,
		});
		sizes();

		expect(handle()).toBeVisible();
		// the end of the column, and under the second row, half a handle back
		expect(handle()).toHaveStyle({ left: '346px', top: '116px' });

		press(cell(2, CODE), 'ArrowDown', { shiftKey: true });

		expect(handle()).toHaveStyle({ top: '156px' });
	});

	test('scrolls while a selection is dragged near its edge, and follows the pointer', () => {
		vi.useFakeTimers();

		const { cell, frame, row, selected, sizes } = laidOut();
		const under = vi.spyOn(document, 'elementFromPoint');

		sizes();
		Object.defineProperty(frame, 'scrollHeight', { value: 300 * ROW });
		fireEvent.mouseDown(cell(1, CODE), { button: 0 });
		focus(cell(1, CODE));

		// the pointer near the bottom edge: the grid scrolls, and the cell under it is reached
		under.mockReturnValue(cell(9, QUANTITY));
		fireEvent.mouseMove(document, { clientX: 300, clientY: ROW * 11 - 2 });
		nextFrame();

		expect(frame.scrollTop).toBeGreaterThan(0);
		expect(selected()).toHaveLength(18);

		// over a row, not a cell: the selection keeps its column
		under.mockReturnValue(row(11));
		nextFrame();

		expect(selected()).toHaveLength(22);

		fireEvent.mouseUp(document);

		const scrolled = frame.scrollTop;

		nextFrame();

		expect(frame.scrollTop).toBe(scrolled);
	});

	test('scrolls while the fill handle is dragged near its edge: the rows that come under the pointer are filled', () => {
		vi.useFakeTimers();

		const { cell, frame, handle, previews, sizes } = laidOut();

		sizes();
		Object.defineProperty(frame, 'scrollHeight', { value: 300 * ROW });
		focus(cell(1, CODE));
		vi.spyOn(document, 'elementFromPoint').mockReturnValue(cell(14, CODE));
		fireEvent.pointerDown(handle(), { button: 0 });
		fireEvent.pointerMove(document, {
			clientX: 300,
			clientY: ROW * 11 - 2,
		});
		nextFrame();

		expect(frame.scrollTop).toBeGreaterThan(0);
		expect(previews()).toBe(13);

		fireEvent.pointerCancel(document);

		expect(previews()).toBe(0);
	});

	test('measures again when its size changes, and stops watching when it leaves the page', () => {
		const { drawn, observer, sizes, unmount } = laidOut();

		sizes();

		expect(observer.count).toBe(1);

		// narrower: the same rows, measured again
		sizes(600);

		expect(drawn()).toHaveLength(24);

		unmount();

		expect(observer.count).toBe(0);
	});
});
