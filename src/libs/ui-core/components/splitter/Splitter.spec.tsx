import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockRect } from '../../__mocks__/rect.mock.ts';
import { Splitter, type SplitterProps } from './Splitter.tsx';

const NAME = 'Resize the panes';
const NOW = 'aria-valuenow';
const KEY = 'test.splitter';

const renderSplitter = (props: Partial<SplitterProps> = {}) =>
	render(
		<Splitter
			data-testid='splitter'
			end={<p>Detail of the report</p>}
			start={<p>List of reports</p>}
			{...props}
		/>,
	);

const separator = () => screen.getByRole('slider', { name: NAME });

const size = () => Number(separator().getAttribute(NOW));

const focusSeparator = async () => {
	await userEvent.tab();
};

describe(Splitter, () => {
	// hooks
	afterEach(() => {
		cleanup();
		localStorage.clear();
		vi.restoreAllMocks();
	});

	// tests
	test('shows both panes, a named separator between them, half each', () => {
		renderSplitter({ className: 'extra' });

		expect(screen.getByTestId('splitter')).toHaveClass('extra');
		expect(screen.getByText('List of reports')).toBeVisible();
		expect(screen.getByText('Detail of the report')).toBeVisible();
		expect(
			['aria-orientation', NOW, 'aria-valuemin', 'aria-valuemax'].map(
				(name) => separator().getAttribute(name),
			),
		).toStrictEqual(['horizontal', '50', '10', '90']);
		// the locale's percent, whether its data puts a space before the sign or not
		expect(separator()).toHaveAttribute(
			'aria-valuetext',
			expect.stringMatching(/^50\s?%$/u),
		);
	});

	test('the separator controls the first pane', () => {
		renderSplitter();

		const controlled = separator().getAttribute('aria-controls') ?? '';

		expect(controlled).not.toBe('');
		expect(
			screen.getByText('List of reports', {
				selector: `#${CSS.escape(controlled)} > p`,
			}),
		).toBeVisible();
	});

	test('moves with ← and → by its step, within its limits', async () => {
		const onSizeChange = vi.fn();

		renderSplitter({ defaultSize: 85, onSizeChange });
		await focusSeparator();

		await userEvent.keyboard('{ArrowRight}');
		const atMax = size();

		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');

		expect(atMax).toBe(90);
		expect(size()).toBe(80);
		expect(onSizeChange).toHaveBeenLastCalledWith(80);
	});

	test('goes to its ends with Home and End', async () => {
		renderSplitter({ max: 70, min: 30 });
		await focusSeparator();

		await userEvent.keyboard('{Home}');
		const atMin = size();

		await userEvent.keyboard('{End}');

		expect(atMin).toBe(30);
		expect(size()).toBe(70);
	});

	test('Enter folds the first pane to its minimum and brings it back', async () => {
		renderSplitter({ defaultSize: 40, min: 15 });
		await focusSeparator();

		await userEvent.keyboard('{Enter}');
		const folded = size();

		await userEvent.keyboard('{Enter}');

		expect(folded).toBe(15);
		expect(size()).toBe(40);
	});

	test('vertical: one pane over the other, moved with ↑ and ↓', async () => {
		renderSplitter({ orientation: 'vertical', step: 10 });
		await focusSeparator();

		await userEvent.keyboard('{ArrowDown}');
		const down = size();

		await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowLeft}');

		expect(separator()).toHaveAttribute('aria-orientation', 'vertical');
		expect([down, size()]).toStrictEqual([60, 40]);
	});

	test('in a right-to-left page, ← grows the first pane', async () => {
		render(
			<div dir='rtl'>
				<Splitter end='Detalle' start='Lista' />
			</div>,
		);
		await focusSeparator();

		await userEvent.keyboard('{ArrowLeft}');

		expect(size()).toBe(55);
	});

	test('follows a drag of the separator, until it is let go', () => {
		renderSplitter();

		mockRect(screen.getByTestId('splitter'), {
			height: 400,
			left: 100,
			top: 0,
			width: 1000,
		});
		fireEvent.pointerDown(separator(), {
			pointerId: 1,
			button: 0,
			clientX: 600,
		});
		fireEvent.pointerMove(separator(), { pointerId: 1, clientX: 400 });
		const dragged = size();

		fireEvent.pointerUp(separator(), { pointerId: 1 });
		fireEvent.pointerMove(separator(), { pointerId: 1, clientX: 900 });

		expect(dragged).toBe(30);
		expect(size()).toBe(30);
	});

	test('a vertical drag follows the height, within the limits', () => {
		renderSplitter({ orientation: 'vertical' });

		mockRect(screen.getByTestId('splitter'), {
			height: 500,
			left: 0,
			top: 100,
			width: 800,
		});
		fireEvent.pointerDown(separator(), {
			pointerId: 1,
			button: 0,
			clientY: 350,
		});
		fireEvent.pointerMove(separator(), { pointerId: 1, clientY: 580 });

		expect(size()).toBe(90);
	});

	test('a press with another button, or a move without a press, moves nothing', () => {
		renderSplitter();

		mockRect(screen.getByTestId('splitter'), {
			height: 400,
			left: 0,
			top: 0,
			width: 1000,
		});
		fireEvent.pointerMove(separator(), { pointerId: 1, clientX: 200 });
		fireEvent.pointerDown(separator(), {
			pointerId: 1,
			button: 2,
			clientX: 500,
		});
		fireEvent.pointerMove(separator(), { pointerId: 1, clientX: 200 });

		expect(size()).toBe(50);
	});

	test('a lost pointer ends the drag', () => {
		renderSplitter();

		mockRect(screen.getByTestId('splitter'), {
			height: 400,
			left: 0,
			top: 0,
			width: 1000,
		});
		fireEvent.pointerDown(separator(), {
			pointerId: 1,
			button: 0,
			clientX: 500,
		});
		fireEvent.pointerCancel(separator(), { pointerId: 1 });
		fireEvent.pointerMove(separator(), { pointerId: 1, clientX: 200 });

		expect(size()).toBe(50);
	});

	test('remembers its size under its storage key', async () => {
		localStorage.setItem(KEY, '35');
		renderSplitter({ storageKey: KEY });
		const restored = size();

		await focusSeparator();
		await userEvent.keyboard('{ArrowRight}');

		expect(restored).toBe(35);
		expect(localStorage.getItem(KEY)).toBe('40');
	});

	test('ignores a stored size that is not one, or out of its limits', () => {
		localStorage.setItem(KEY, 'ancho');
		const { unmount } = renderSplitter({ storageKey: KEY });
		const notNumber = size();

		unmount();
		localStorage.setItem(KEY, '99');
		renderSplitter({ storageKey: KEY });

		expect([notNumber, size()]).toStrictEqual([50, 90]);
	});

	test('works with the storage blocked', async () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('blocked');
		});

		renderSplitter({ storageKey: KEY });
		await focusSeparator();
		await userEvent.keyboard('{End}');

		expect(size()).toBe(90);
	});

	test('follows the size it is given', async () => {
		const Controlled = () => {
			const [width, setWidth] = useState(30);

			return (
				<>
					<button onClick={() => setWidth(60)} type='button'>
						Ensanchar
					</button>
					<Splitter
						end='Detalle'
						onSizeChange={setWidth}
						size={width}
						start='Lista'
					/>
				</>
			);
		};

		render(<Controlled />);
		const first = size();

		await userEvent.click(
			screen.getByRole('button', { name: 'Ensanchar' }),
		);

		expect([first, size()]).toStrictEqual([30, 60]);
	});

	test('takes the name given to its separator', () => {
		render(
			<Splitter
				end='Detalle'
				labels={{ separator: 'Width of the list' }}
				start='Lista'
			/>,
		);

		expect(
			screen.getByRole('slider', { name: 'Width of the list' }),
		).toBeInTheDocument();
	});

	describe('in Spanish', () => {
		inChile();

		test('names its separator and says its share as Spanish writes it', () => {
			renderSplitter({ defaultSize: 40 });

			expect(
				screen.getByRole('slider', { name: 'Redimensionar paneles' }),
			).toHaveAttribute(
				'aria-valuetext',
				expect.stringMatching(/^40\s?%$/u),
			);
		});
	});
});
