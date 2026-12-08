import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { CountdownButton } from './CountdownButton.tsx';

inChile();

const LABELS = { waiting: (time: string) => `Reenviar en ${time}` };

const button = () => screen.getByRole('button');
const status = () => screen.getByRole('status');

/** Lets some seconds go by, and React draw what they changed. */
const pass = (seconds: number) =>
	act(() => {
		vi.advanceTimersByTime(seconds * 1000);
	});

describe(CountdownButton, () => {
	// hooks
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	// tests
	test('waits from the start, counting down in its text', () => {
		render(
			<CountdownButton labels={LABELS} seconds={60}>
				Reenviar código
			</CountdownButton>,
		);

		expect(button()).toHaveAccessibleName('Reenviar en 1:00');
		expect(button()).toHaveAttribute('aria-disabled', 'true');
		expect(button()).toHaveAttribute('data-waiting');

		pass(18);

		expect(button()).toHaveAccessibleName('Reenviar en 0:42');
	});

	test('becomes the action at the end, and says so once', () => {
		const onComplete = vi.fn();

		render(
			<CountdownButton
				labels={LABELS}
				onComplete={onComplete}
				seconds={3}
			>
				Reenviar código
			</CountdownButton>,
		);

		pass(3);

		expect(button()).toHaveAccessibleName('Reenviar código');
		expect(button()).not.toHaveAttribute('aria-disabled');
		expect(status()).toHaveTextContent('Reenviar código');
		expect(onComplete).toHaveBeenCalledOnce();

		pass(5);

		expect(onComplete).toHaveBeenCalledOnce();
	});

	test('does not read every second: its status says only when the wait starts', () => {
		render(
			<CountdownButton labels={LABELS} seconds={60}>
				Reenviar código
			</CountdownButton>,
		);

		expect(status()).toHaveTextContent('Reenviar en 1:00');

		pass(10);

		expect(status()).toHaveTextContent('Reenviar en 1:00');
	});

	test('does nothing while it waits, and keeps the focus', () => {
		const onClick = vi.fn();

		render(
			<CountdownButton onClick={onClick} seconds={10}>
				Reenviar código
			</CountdownButton>,
		);
		button().focus();
		fireEvent.click(button());

		expect(onClick).not.toHaveBeenCalled();
		expect(button()).toHaveFocus();
		expect(button()).toHaveAccessibleName('Disponible en 0:10');
	});

	test('runs the action when ready and waits again', () => {
		const onClick = vi.fn();

		render(
			<CountdownButton autoStart={false} onClick={onClick} seconds={30}>
				Reenviar código
			</CountdownButton>,
		);

		expect(button()).toHaveAccessibleName('Reenviar código');

		fireEvent.click(button());

		expect(onClick).toHaveBeenCalledOnce();
		expect(button()).toHaveAccessibleName('Disponible en 0:30');
		expect(status()).toHaveTextContent('Disponible en 0:30');
	});

	test('is busy while an action that returns a promise runs, then waits again', async () => {
		const sending = Promise.withResolvers<undefined>();

		render(
			<CountdownButton
				autoStart={false}
				onClick={() => sending.promise}
				seconds={30}
			>
				Reenviar código
			</CountdownButton>,
		);

		fireEvent.click(button());

		expect(button()).toHaveAttribute('aria-busy', 'true');

		await act(async () => {
			sending.resolve(undefined);
			await sending.promise;
		});

		expect(button()).not.toHaveAttribute('aria-busy');
		expect(button()).toHaveAccessibleName('Disponible en 0:30');
	});

	test('stays ready when the action fails', async () => {
		const failing = Promise.withResolvers<undefined>();

		render(
			<CountdownButton
				autoStart={false}
				onClick={() => failing.promise}
				seconds={30}
			>
				Reenviar código
			</CountdownButton>,
		);

		fireEvent.click(button());

		await act(async () => {
			failing.reject(new Error('No se pudo enviar'));
			await Promise.allSettled([failing.promise]);
		});

		expect(button()).not.toHaveAttribute('aria-busy');
		expect(button()).toHaveAccessibleName('Reenviar código');
	});

	test('says it is ready in its own words when its text is not plain', () => {
		render(
			<CountdownButton
				autoStart={false}
				labels={{ ready: 'Puede llamar' }}
			>
				<strong>Volver a llamar</strong>
			</CountdownButton>,
		);

		expect(status()).toHaveTextContent('Puede llamar');
	});

	test('passes its class, its ref and the native props to the button', () => {
		const ref = createRef<HTMLButtonElement>();

		render(
			<CountdownButton
				className='extra'
				name='resend'
				ref={ref}
				variant='outlined'
			>
				Reenviar código
			</CountdownButton>,
		);

		expect(button()).toHaveClass('extra');
		expect(button()).toHaveAttribute('name', 'resend');
		expect(ref.current).toBe(button());
	});
});
