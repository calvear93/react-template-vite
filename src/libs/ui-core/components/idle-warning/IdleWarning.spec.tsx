import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { IdleWarning } from './IdleWarning.tsx';

inChile();

const TITLE = 'Su sesión está por expirar';
const STAY = 'Seguir conectado';
const TIMEOUT = 5 * 60_000;
const WARN = 60_000;

/** Lets the time go by, the timers of the warning running. */
const wait = (ms: number) => {
	act(() => {
		vi.advanceTimersByTime(ms);
	});
};

const dialog = () => screen.queryByRole('alertdialog', { name: TITLE });

/** A BroadcastChannel among the instances of the test: what one posts, the others of its name hear. */
const mockChannel = () => {
	const open = new Set<FakeChannel>();

	class FakeChannel extends EventTarget {
		close() {
			open.delete(this);
		}

		postMessage(data: unknown) {
			for (const other of open)
				if (other !== this && other.name === this.name)
					other.dispatchEvent(new MessageEvent('message', { data }));
		}

		constructor(readonly name: string) {
			super();
			open.add(this);
		}
	}

	vi.stubGlobal('BroadcastChannel', FakeChannel);

	return {
		/** Another tab of the app: what it says, this one hears. */
		tab: () => new FakeChannel('ui.idle'),
	};
};

describe(IdleWarning, () => {
	const renderWarning = (props = {}) => {
		const handlers = { onSignOut: vi.fn(), onTimeout: vi.fn() };

		render(
			<IdleWarning
				timeout={TIMEOUT}
				warnBefore={WARN}
				{...handlers}
				{...props}
			/>,
		);

		return handlers;
	};

	// hooks
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	// tests
	test('shows nothing while the person is there', () => {
		renderWarning();
		wait(TIMEOUT - WARN - 1);

		expect(dialog()).not.toBeInTheDocument();
	});

	test('warns a minute before the end, the focus on staying, and counts down', () => {
		renderWarning();
		wait(TIMEOUT - WARN);

		expect(dialog()).toHaveAccessibleDescription(
			'Por su seguridad, la sesión se cerrará por inactividad en 1:00.',
		);
		expect(screen.getByRole('button', { name: STAY })).toHaveFocus();

		wait(1000);

		expect(screen.getByText(/en 0:59\.$/u)).toBeInTheDocument();

		wait(50_000);

		expect(screen.getByText(/en 0:09\.$/u)).toBeInTheDocument();
	});

	test('ends the session at zero', () => {
		const { onSignOut, onTimeout } = renderWarning();

		wait(TIMEOUT - 1);

		expect(onTimeout).not.toHaveBeenCalled();

		wait(1);

		expect(onTimeout).toHaveBeenCalledOnce();
		expect(onSignOut).not.toHaveBeenCalled();
		expect(dialog()).not.toBeInTheDocument();
	});

	test('counts again from any activity before the warning', () => {
		renderWarning();
		wait(TIMEOUT - WARN - 10_000);
		fireEvent.keyDown(document.body, { key: 'a' });
		wait(10_000);

		expect(dialog()).not.toBeInTheDocument();

		fireEvent.pointerMove(document.body);
		wait(TIMEOUT - WARN);

		expect(dialog()).toBeInTheDocument();
	});

	test('keeps the warning when the pointer moves: it waits for an answer', () => {
		const { onTimeout } = renderWarning();

		wait(TIMEOUT - WARN);
		fireEvent.pointerMove(document.body);
		wait(WARN);

		expect(onTimeout).toHaveBeenCalledOnce();
	});

	test('stays with «Seguir conectado», and the count starts again', () => {
		const { onTimeout } = renderWarning();

		wait(TIMEOUT - WARN);
		fireEvent.click(screen.getByRole('button', { name: STAY }));

		expect(dialog()).not.toBeInTheDocument();

		wait(TIMEOUT - WARN - 1);

		expect(dialog()).not.toBeInTheDocument();
		expect(onTimeout).not.toHaveBeenCalled();
	});

	test('stays with Escape', () => {
		const { onSignOut } = renderWarning();

		wait(TIMEOUT - WARN);
		fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

		expect(dialog()).not.toBeInTheDocument();
		expect(onSignOut).not.toHaveBeenCalled();
	});

	test('signs out with «Cerrar sesión», and the count ends', () => {
		const { onSignOut, onTimeout } = renderWarning();

		wait(TIMEOUT - WARN);
		fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
		wait(WARN);

		expect(onSignOut).toHaveBeenCalledOnce();
		expect(onTimeout).not.toHaveBeenCalled();
		expect(dialog()).not.toBeInTheDocument();
	});

	test('signs out through onTimeout when there is no onSignOut', () => {
		const { onTimeout } = renderWarning({ onSignOut: undefined });

		wait(TIMEOUT - WARN);
		fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

		expect(onTimeout).toHaveBeenCalledOnce();
	});

	test('hears the activity of another tab, and its answer to the warning', () => {
		const channel = mockChannel();
		const other = channel.tab();

		renderWarning();
		wait(TIMEOUT - WARN - 10_000);
		other.postMessage({ at: Date.now() });
		wait(10_000);

		expect(dialog()).not.toBeInTheDocument();

		wait(TIMEOUT - WARN);

		expect(dialog()).toBeInTheDocument();

		// «Seguir conectado» in the other tab
		act(() => {
			other.postMessage({ at: Date.now() });
		});

		expect(dialog()).not.toBeInTheDocument();
	});

	test('tells the other tabs of its activity, once in a while', () => {
		const channel = mockChannel();
		const other = channel.tab();
		const heard = vi.fn();

		other.addEventListener('message', heard);
		renderWarning();
		fireEvent.pointerDown(document.body);
		fireEvent.pointerMove(document.body);

		expect(heard).toHaveBeenCalledOnce();

		wait(5000);
		fireEvent.pointerMove(document.body);

		expect(heard).toHaveBeenCalledTimes(2);
	});

	test('looks at the time when the tab comes back, its timers asleep meanwhile', () => {
		const { onTimeout } = renderWarning();

		vi.setSystemTime(Date.now() + TIMEOUT + 1000);
		fireEvent(document, new Event('visibilitychange'));

		expect(onTimeout).toHaveBeenCalledOnce();
	});

	test('keeps the warning on any other key, a hidden tab or a late message', () => {
		const channel = mockChannel();
		const other = channel.tab();
		const { onTimeout } = renderWarning();

		wait(TIMEOUT - WARN);
		fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Tab' });
		fireEvent(document, new Event('visibilitychange'));

		expect(dialog()).toBeInTheDocument();

		wait(WARN);
		// ended here: what another tab says no longer counts
		act(() => {
			other.postMessage({ at: Date.now() });
		});

		expect(onTimeout).toHaveBeenCalledOnce();
		expect(dialog()).not.toBeInTheDocument();
	});

	test('counts nothing while disabled', () => {
		const { onTimeout } = renderWarning({ disabled: true });

		wait(TIMEOUT * 2);

		expect(dialog()).not.toBeInTheDocument();
		expect(onTimeout).not.toHaveBeenCalled();
	});

	test('takes the texts given', () => {
		renderWarning({ labels: { stay: 'Continuar aquí', title: undefined } });
		wait(TIMEOUT - WARN);

		expect(
			screen.getByRole('button', { name: 'Continuar aquí' }),
		).toBeInTheDocument();
		expect(dialog()).toBeInTheDocument();
	});
});
