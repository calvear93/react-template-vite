import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import { type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockPopover } from '../../__mocks__/popover.mock.ts';
import { UiProvider } from '../../theme/Ui.provider.tsx';
import { Dialog } from '../dialog/Dialog.tsx';
import { type TourStep } from './tour.model.ts';
import { startTour, stopTour, type TourOptions } from './tour.start.ts';

inChile();

const NEXT = 'Siguiente';
const FINISH = 'Terminar';
const DO_IT = 'Hacerlo por mí';
const BACK = 'Atrás';
const GO = 'Ir';
const TARGET = { target: 'one', text: 'b', title: 'Uno' } satisfies TourStep;
const LAST = { text: 'c', title: 'Dos' } satisfies TourStep;

const pass = (ms = 100) =>
	act(async () => {
		await vi.advanceTimersByTimeAsync(ms);
	});
const card = () => screen.queryByRole('dialog', { name: /^(?!Ficha)/u });
const title = () => {
	const shown = card();

	return shown
		? within(shown).queryByRole('heading', { level: 2 })?.textContent
		: undefined;
};
const button = (name: string) => screen.getByRole('button', { name });
const click = async (name: string, wait?: number) => {
	fireEvent.click(button(name));
	await pass(wait);
};

/** The address of a page without a router. */
let address = '/';
const go = vi.fn((route: string) => {
	address = route;
});
const onEnd = vi.fn();

const Part = ({ children, name }: { name: string; children?: ReactNode }) => (
	<div data-tour={name}>
		{children ?? <button type='button'>{GO}</button>}
	</div>
);

const page = (children: ReactNode) => (
	<UiProvider>
		<main data-testid='page' tabIndex={-1}>
			{children}
		</main>
	</UiProvider>
);

const begin = async (
	steps: readonly TourStep[],
	options: Partial<TourOptions> = {},
) => {
	await act(async () => {
		await startTour({
			go,
			onEnd,
			steps,
			current: () => address,
			...options,
		});
	});
	await pass();
};

describe(startTour, () => {
	// hooks
	beforeEach(() => {
		vi.useFakeTimers();
		mockPopover();
		address = '/';
		// happy-dom has no layout: what is in the page is in sight
		vi.spyOn(
			HTMLElement.prototype,
			'getBoundingClientRect',
		).mockImplementation(() => {
			return new DOMRect(100, 100, 50, 50);
		});
	});

	afterEach(async () => {
		await act(async () => {
			void stopTour();
			await vi.advanceTimersByTimeAsync(100);
		});
		cleanup();
		vi.useRealTimers();
		vi.restoreAllMocks();
		vi.clearAllMocks();
	});

	// tests
	test('goes through its steps, back too, and ends', async () => {
		render(page(<Part name='one' />));
		await begin([{ text: 'a', title: 'Hola' }, TARGET]);

		expect(
			screen.queryByRole('button', { name: BACK }),
		).not.toBeInTheDocument();

		await click(NEXT);

		expect(title()).toBe('Uno');

		fireEvent.keyDown(button(FINISH), { key: 'ArrowLeft' });
		await pass();

		expect(title()).toBe('Hola');

		fireEvent.keyDown(button(NEXT), { key: 'ArrowRight' });
		await pass();
		await click(FINISH);

		expect(card()).not.toBeInTheDocument();
		expect(onEnd.mock.calls).toStrictEqual([
			[{ completed: true, index: 1 }],
		]);
	});

	test('draws the strong words and the keys of a text', async () => {
		render(page(null));
		await begin([{ text: 'Use **esto** o [[Alt+1]]', title: 'Hola' }]);

		expect(card()).toHaveAccessibleDescription(/Use esto o Alt ?\+ ?1/u);
		expect(screen.getByText('esto').tagName).toBe('STRONG');
	});

	test('leaves the page out of reach while it explains, and gives it back', async () => {
		const { container } = render(page(<Part name='one' />));

		await begin([TARGET]);

		expect(container.inert).toBe(true);
		expect(button(FINISH)).toHaveFocus();

		fireEvent.keyDown(button(FINISH), { key: 'Escape' });
		await pass();

		expect(card()).not.toBeInTheDocument();
		expect(container.inert).toBe(false);
		expect(onEnd.mock.calls).toStrictEqual([
			[{ completed: false, index: 0 }],
		]);
	});

	test('keeps Tab in the card while it explains', async () => {
		render(page(null));
		await begin([LAST]);

		fireEvent.keyDown(button('Salir del tutorial'), { key: 'Tab' });

		expect(button(FINISH)).toHaveFocus();

		fireEvent.keyDown(button(FINISH), { key: 'Tab', shiftKey: true });

		expect(button('Salir del tutorial')).toHaveFocus();
	});

	test('goes on by itself once the person presses what it asks for', async () => {
		const { container } = render(page(<Part name='one' />));

		await begin([{ ...TARGET, do: 'click' }, LAST]);

		expect(container.inert).toBe(false);
		expect(button(GO)).toHaveFocus();

		await click(GO);

		expect(title()).toBe('Dos');
	});

	test('scrolls its text with the keys, from its top in each step', async () => {
		render(page(<Part name='one' />));
		await begin([{ text: 'a', title: 'Hola' }, TARGET]);

		// eslint-disable-next-line testing-library/no-node-access -- the part that scrolls has no role
		const words = document.querySelector('[data-tour-words]')!;

		fireEvent.keyDown(button(NEXT), { key: 'ArrowDown' });
		fireEvent.keyDown(button(NEXT), { key: 'ArrowDown' });
		fireEvent.keyDown(button(NEXT), { key: 'ArrowUp' });

		expect(words.scrollTop).toBe(40);

		await click(NEXT);

		expect(title()).toBe('Uno');
		expect(words.scrollTop).toBe(0);
	});

	test('presses it for whoever would rather look', async () => {
		const onClick = vi.fn();

		render(
			page(
				<Part name='one'>
					<button onClick={onClick} type='button'>
						{GO}
					</button>
				</Part>,
			),
		);
		await begin([{ ...TARGET, do: 'click' }, LAST]);
		// the arrow is no way to press it by accident
		fireEvent.keyDown(button(DO_IT), { key: 'ArrowRight' });
		await pass();

		expect(title()).toBe('Uno');

		await click(DO_IT);

		expect(onClick).toHaveBeenCalledOnce();
		expect(title()).toBe('Dos');
	});

	test('opens the first row of a list, not the buttons over it', async () => {
		const onFilter = vi.fn();
		const list = (row?: ReactNode) =>
			page(
				<Part name='one'>
					<button onClick={onFilter} type='button'>
						Filtro
					</button>
					<table>
						<tbody>{row}</tbody>
					</table>
				</Part>,
			);
		const { rerender } = render(list());

		await begin([{ ...TARGET, do: 'navigate' }, LAST]);
		await click(DO_IT);

		expect(card()).toHaveTextContent('No hay nada que elegir aquí');

		rerender(
			list(
				<tr>
					<td>
						<button onClick={() => go('/ana')} type='button'>
							Ana
						</button>
					</td>
				</tr>,
			),
		);
		await click(DO_IT);

		expect(title()).toBe('Dos');
		expect(onFilter).not.toHaveBeenCalled();
	});

	test('says well done when they write, and waits for them', async () => {
		render(
			page(
				<Part name='one'>
					<input aria-label='Nombre' />
				</Part>,
			),
		);
		await begin([{ ...TARGET, do: 'type' }, LAST]);
		fireEvent.input(screen.getByRole('textbox'), {
			target: { value: 'a' },
		});
		await pass();

		expect(title()).toBe('Uno');
		expect(card()).toHaveTextContent('¡Bien!');
	});

	test('goes to the page of a step, and goes on when the person changes of page', async () => {
		render(page(<Part name='one' />));
		await begin([{ ...TARGET, do: 'navigate', route: '/uno' }, LAST]);

		expect(go).toHaveBeenCalledExactlyOnceWith('/uno');

		// the filters of the page are no change of page
		address = '/uno?q=a';
		await pass();

		expect(title()).toBe('Uno');

		address = '/dos';
		await pass();

		expect(title()).toBe('Dos');

		// back is where that step was
		await click(BACK);

		expect(title()).toBe('Uno');
		expect(address).toBe('/uno?q=a');
	});

	test('waits for a part that is still loading, longer than for one that is not there', async () => {
		const { rerender } = render(page(<div aria-busy='true' />));

		await begin([TARGET, LAST]);
		await pass(8000);

		expect(title()).toBeUndefined();

		rerender(page(<Part name='one' />));
		await pass();

		expect(title()).toBe('Uno');
		expect(card()).not.toHaveTextContent('no está en pantalla');
	});

	test('says that a part is not there and lets go on, or skips an optional one', async () => {
		render(page(null));
		await begin([
			{ ...TARGET, do: 'click' },
			{ ...TARGET, optional: true, title: 'Dos' },
			{ text: 'd', title: 'Tres' },
		]);
		await pass(4500);

		expect(title()).toBe('Uno');
		expect(card()).toHaveTextContent('no está en pantalla');

		await click(NEXT, 1000);

		expect(title()).toBe('Tres');

		// back over the one that was skipped, and over the one that never showed
		await click(BACK, 6500);

		expect(title()).toBe('Uno');
	});

	test('finds again a part that was drawn again', async () => {
		const { rerender } = render(page(<Part key='a' name='one' />));

		await begin([{ ...TARGET, do: 'click' }]);
		rerender(page(<Part key='b' name='one' />));
		await pass(300);

		expect(title()).toBe('Uno');
		expect(button(GO)).toHaveFocus();
	});

	test('goes into the dialog a step opens, and leaves it for a part of the page', async () => {
		const Page = () => {
			const [isOpen, setIsOpen] = useState(false);

			return (
				<>
					<Part name='one'>
						<button onClick={() => setIsOpen(true)} type='button'>
							{GO}
						</button>
					</Part>
					<Dialog
						onOpenChange={setIsOpen}
						open={isOpen}
						title='Ficha'
					>
						<Part name='inside'>Dentro de la ficha</Part>
					</Dialog>
				</>
			);
		};
		const record = () => screen.queryByRole('dialog', { name: 'Ficha' });

		render(page(<Page />));
		await begin([
			{ ...TARGET, do: 'click' },
			{ target: 'inside', text: 'c', title: 'Dentro' },
			{ ...TARGET, title: 'Fuera' },
		]);
		await click(GO, 200);

		expect(title()).toBe('Dentro');
		expect(record()).toContainElement(card());

		await click(NEXT, 1000);

		expect(record()).not.toBeInTheDocument();
		expect(title()).toBe('Fuera');

		// the dialog is gone: back goes to what opened it
		await click(BACK, 2000);

		expect(title()).toBe('Uno');
	});

	test('ends with what comes after', async () => {
		const onSelect = vi.fn();

		render(page(null));
		await begin([LAST], {
			ending: {
				text: 'Terminó **todo**',
				title: '¡Listo!',
				actions: [
					{ label: 'Cerrar', variant: 'ghost' },
					{ label: 'Otro', onSelect },
				],
			},
		});
		await click(FINISH);

		expect(title()).toBe('¡Listo!');
		expect(button('Otro')).toHaveFocus();
		expect(onEnd).toHaveBeenCalledExactlyOnceWith({
			completed: true,
			index: 0,
		});

		await click('Otro');

		expect(card()).not.toBeInTheDocument();
		expect(onSelect).toHaveBeenCalledOnce();
	});

	test('takes the place of the one on screen', async () => {
		render(page(null));
		await begin([{ text: 'a', title: 'Primero' }]);
		await begin([LAST], { onEnd: undefined });

		expect(title()).toBe('Dos');
		expect(onEnd).toHaveBeenCalledOnce();
	});

	test('does not start once it was stopped while the one before left', async () => {
		render(page(null));
		await begin([{ text: 'a', title: 'Primero' }]);
		await act(async () => {
			const isStarted = startTour({
				go,
				steps: [LAST],
				current: () => address,
			});

			await stopTour();
			await isStarted;
		});
		await pass();

		expect(card()).not.toBeInTheDocument();
	});

	test('leaves with the application', async () => {
		const { baseElement, unmount } = render(page(null));

		await begin([LAST]);
		unmount();
		await pass();

		// the container of the test alone
		expect(baseElement.innerHTML).toBe('<div></div>');
	});
});
