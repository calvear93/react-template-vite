import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mockAnimations } from '../../__mocks__/animations.mock.ts';
import {
	configureToasts,
	dismissToast,
	getToasts,
	toast,
} from './toast.store.ts';
import { Toaster } from './Toaster.tsx';

describe(Toaster, () => {
	// hooks
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		act(() => {
			dismissToast();
			configureToasts();
		});
		vi.useRealTimers();
	});

	// tests
	test('is a named region that starts empty, each toast announcing itself', () => {
		render(<Toaster labels={{ region: 'Notificaciones' }} />);

		const region = screen.getByRole('region', { name: 'Notificaciones' });

		// a live region around live toasts would say each one twice
		expect(region).not.toHaveAttribute('aria-live');
		expect(region).toBeEmptyDOMElement();
	});

	test.each(['info', 'success', 'warning'] as const)(
		'shows a %s toast as a status with its message and description',
		(tone) => {
			render(<Toaster />);

			act(() => {
				toast('Cambios guardados', {
					description: 'Se notificó al trabajador',
					tone,
				});
			});

			expect(screen.getByRole('status')).toHaveTextContent(
				'Cambios guardadosSe notificó al trabajador',
			);
		},
	);

	test('announces a danger toast at once', () => {
		render(<Toaster position='bottom-left' />);

		act(() => {
			toast('No se pudo enviar', { tone: 'danger' });
		});

		expect(screen.getByRole('alert')).toHaveTextContent(
			'No se pudo enviar',
		);
	});

	test('takes a toast away by itself after its time', () => {
		render(<Toaster />);

		act(() => {
			toast('Listo');
			toast('Rápido', { duration: 1000 });
		});

		act(() => {
			vi.advanceTimersByTime(1000);
		});

		expect(screen.getByRole('status')).toHaveTextContent('Listo');

		act(() => {
			vi.advanceTimersByTime(3500);
		});

		expect(screen.queryByRole('status')).not.toBeInTheDocument();
	});

	test('keeps an error until it is closed, unless it is given a time', () => {
		render(<Toaster />);

		act(() => {
			toast('No se pudo guardar', { tone: 'danger' });
			toast('No se pudo enviar', { duration: 1000, tone: 'danger' });
		});
		act(() => {
			vi.advanceTimersByTime(60_000);
		});

		expect(screen.getByText('No se pudo guardar')).toBeInTheDocument();
		expect(screen.queryByText('No se pudo enviar')).not.toBeInTheDocument();
	});

	test('does not stack the same toast: the one on screen starts its time again', () => {
		render(<Toaster />);

		let first = 0;
		let again = 0;

		act(() => {
			first = toast('No se pudo cargar', { tone: 'danger' });
			again = toast('No se pudo cargar', { tone: 'danger' });
		});

		expect(again).toBe(first);
		expect(screen.getAllByRole('alert')).toHaveLength(1);

		act(() => {
			toast('Guardado', { duration: 1000 });
		});
		act(() => {
			vi.advanceTimersByTime(800);
			toast('Guardado', { duration: 1000 });
		});
		act(() => {
			vi.advanceTimersByTime(800);
		});

		expect(screen.getByText('Guardado')).toBeInTheDocument();

		act(() => {
			vi.advanceTimersByTime(60_000);
		});

		expect(screen.queryByText('Guardado')).not.toBeInTheDocument();
	});

	test('keeps a toast without a duration until it is closed', () => {
		render(<Toaster labels={{ close: 'Quitar aviso' }} />);

		act(() => {
			toast('Sesión por expirar', { duration: 0 });
		});
		act(() => {
			vi.advanceTimersByTime(60_000);
		});

		fireEvent.click(
			within(screen.getByRole('status')).getByRole('button', {
				name: 'Quitar aviso',
			}),
		);

		expect(screen.queryByRole('status')).not.toBeInTheDocument();
	});

	test.each([
		{ enter: 'mouseEnter', how: 'the pointer', leave: 'mouseLeave' },
		{ enter: 'focus', how: 'the focus', leave: 'blur' },
	] as const)(
		'stops its countdown while $how is on it, and starts it over after',
		({ enter, leave }) => {
			render(<Toaster />);

			act(() => {
				toast('Guardado', { duration: 1000 });
			});

			const item = screen.getByRole('status');
			const target =
				enter === 'focus' ? within(item).getByRole('button') : item;

			act(() => {
				vi.advanceTimersByTime(900);
			});
			fireEvent[enter](target);
			act(() => {
				vi.advanceTimersByTime(5000);
			});

			expect(item).toBeInTheDocument();

			fireEvent[leave](target);
			act(() => {
				vi.advanceTimersByTime(999);
			});

			expect(item).toBeInTheDocument();

			act(() => {
				vi.advanceTimersByTime(1);
			});

			expect(item).not.toBeInTheDocument();
		},
	);

	test('dismisses one toast by its id, or all of them', () => {
		render(<Toaster />);

		let first = 0;

		act(() => {
			first = toast('Uno', { duration: 0 });
			toast('Dos', { duration: 0 });
			toast('Tres', { duration: 0 });
		});

		expect(getToasts()).toHaveLength(3);

		act(() => {
			dismissToast(first);
		});

		expect(
			screen.getAllByRole('status').map((item) => item.textContent),
		).toStrictEqual(['Dos', 'Tres']);

		act(() => {
			dismissToast();
		});

		expect(screen.queryByRole('status')).not.toBeInTheDocument();
	});

	test('keeps a dismissed toast in its place for the moment its way out takes', async () => {
		const animations = mockAnimations();

		render(<Toaster />);

		let first = 0;

		act(() => {
			first = toast('Uno', { duration: 0 });
			toast('Dos', { duration: 0 });
		});
		act(() => {
			dismissToast(first);
			toast('Tres', { duration: 0 });
		});

		// out of the store, still on the screen where it was, the new one after them
		expect(getToasts()).toHaveLength(2);
		expect(
			screen.getAllByRole('status').map((item) => item.textContent),
		).toStrictEqual(['Uno', 'Dos', 'Tres']);
		expect(screen.getAllByRole('status')[0]).toHaveAttribute(
			'data-leaving',
		);

		await act(() => animations.finish());

		expect(
			screen.getAllByRole('status').map((item) => item.textContent),
		).toStrictEqual(['Dos', 'Tres']);
	});

	test('moves its toasts as it says, and one as it says itself', () => {
		render(<Toaster motion={{ animation: 'pop', duration: 300 }} />);

		act(() => {
			toast('Uno');
			toast('Dos', { motion: { animation: 'fade' } });
		});

		const [first, second] = screen.getAllByRole('status');

		expect(first).toHaveAttribute('data-entering', 'pop');
		expect(second).toHaveAttribute('data-entering', 'fade');
		// what it does not say is what the toaster says
		expect(second).toHaveStyle({ '--ui-toast-duration': '300ms' });
	});

	test('configureToasts wins over its props, and moves the toasts on screen', () => {
		render(<Toaster offset={8} position='bottom-left' />);

		const region = screen.getByRole('region');
		const corner = region.className;

		expect(region).toHaveStyle({
			'--ui-toaster-x': '8px',
			'--ui-toaster-y': '8px',
		});

		act(() => {
			toast('Uno');
			configureToasts({ offset: { y: 72 }, position: 'top-right' });
		});

		expect(region).toHaveStyle({
			'--ui-toaster-x': '16px',
			'--ui-toaster-y': '72px',
		});
		expect(region.className).not.toBe(corner);

		act(() => {
			configureToasts();
		});

		expect(region.className).toBe(corner);
	});

	test('takes away the one with the focus with Escape, and nothing around it', () => {
		const around = vi.fn();

		document.addEventListener('keydown', around);
		render(<Toaster />);

		act(() => {
			toast('Uno', { duration: 0 });
			toast('Dos', { duration: 0 });
		});

		const [first] = screen.getAllByRole('status') as [HTMLElement];
		const close = within(first).getByRole('button');

		fireEvent.keyDown(close, { key: 'Enter' });
		around.mockClear();
		fireEvent.keyDown(close, { key: 'Escape' });
		document.removeEventListener('keydown', around);

		expect(getToasts().map(({ message }) => message)).toStrictEqual([
			'Dos',
		]);
		expect(around).not.toHaveBeenCalled();
	});

	test('takes away the one dragged to its side, its time stopped meanwhile', () => {
		render(<Toaster />);

		act(() => {
			toast('Uno', { duration: 1000 });
			toast('Fijo', { draggable: false, duration: 0 });
		});

		const [item, fixed] = screen.getAllByRole('status') as [
			HTMLElement,
			HTMLElement,
		];
		const drag = (target: HTMLElement) => {
			fireEvent.pointerDown(target, { pointerId: 1, isPrimary: true });
			fireEvent.pointerMove(target, {
				pointerId: 1,
				buttons: 1,
				clientX: 900,
			});
		};

		drag(fixed);

		expect(fixed).not.toHaveAttribute('data-dragging');

		drag(item);
		act(() => {
			vi.advanceTimersByTime(5000);
		});

		expect(item).toHaveAttribute('data-dragging');

		fireEvent.pointerUp(item, { pointerId: 1 });

		expect(item).not.toBeInTheDocument();
		expect(fixed).toBeInTheDocument();
	});
});
