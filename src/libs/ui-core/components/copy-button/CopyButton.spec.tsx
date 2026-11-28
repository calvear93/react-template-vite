import {
	act,
	cleanup,
	fireEvent,
	render,
	renderHook,
	screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { useCopyButton } from './copy-button.hook.ts';
import { CopyButton } from './CopyButton.tsx';

inChile();

describe(CopyButton, () => {
	const clipboard = { writeText: vi.fn<(text: string) => Promise<void>>() };

	/** Presses the button and lets the clipboard answer. */
	const press = async (name: string) => {
		fireEvent.click(screen.getByRole('button', { name }));
		// the clipboard answers in a later task: let it, and React render what it said
		await act(() => Promise.resolve());
	};

	// hooks
	beforeEach(() => {
		clipboard.writeText.mockReset().mockResolvedValue();
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: clipboard,
		});
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
		Reflect.deleteProperty(navigator, 'clipboard');
	});

	// tests
	test('is a button named by what it copies, with the class and ref given', () => {
		const ref = { current: null as HTMLButtonElement | null };

		render(<CopyButton className='extra' ref={ref} value='12345678-5' />);

		const button = screen.getByRole('button', { name: 'Copiar' });

		expect(button).toHaveClass('extra');
		expect(ref.current).toBe(button);
		expect(screen.getByRole('status')).toBeEmptyDOMElement();
	});

	test('copies its value and says so', async () => {
		const onCopied = vi.fn();

		render(<CopyButton onCopied={onCopied} value='12345678-5' />);
		await press('Copiar');

		expect(clipboard.writeText).toHaveBeenCalledWith('12345678-5');
		expect(onCopied).toHaveBeenCalledWith('12345678-5');
		expect(screen.getByRole('button', { name: 'Copiado' })).toHaveAttribute(
			'data-state',
			'copied',
		);
		expect(screen.getByRole('status')).toHaveTextContent('Copiado');
	});

	test('goes back to copy again once its time is up', async () => {
		vi.useFakeTimers();

		render(<CopyButton value='12345678-5' />);
		await press('Copiar');

		await act(() => vi.advanceTimersByTimeAsync(1999));
		expect(screen.getByRole('button', { name: 'Copiado' })).toBeVisible();

		await act(() => vi.advanceTimersByTimeAsync(1));
		expect(screen.getByRole('button', { name: 'Copiar' })).toHaveAttribute(
			'data-state',
			'idle',
		);
		expect(screen.getByRole('status')).toBeEmptyDOMElement();
	});

	test('starts the wait again when pressed before it went back', async () => {
		vi.useFakeTimers();

		render(<CopyButton timeout={1000} value='folio' />);
		await press('Copiar');
		await act(() => vi.advanceTimersByTimeAsync(800));
		await press('Copiado');
		await act(() => vi.advanceTimersByTimeAsync(800));

		expect(screen.getByRole('button', { name: 'Copiado' })).toBeVisible();
		expect(clipboard.writeText).toHaveBeenCalledTimes(2);

		await act(() => vi.advanceTimersByTimeAsync(200));
		expect(screen.getByRole('button', { name: 'Copiar' })).toBeVisible();
	});

	test('says it could not copy, and why to onError, when the clipboard refuses', async () => {
		const failure = new Error('NotAllowedError');
		const onCopied = vi.fn();
		const onError = vi.fn();

		clipboard.writeText.mockRejectedValue(failure);
		render(
			<CopyButton onCopied={onCopied} onError={onError} value='folio' />,
		);
		await press('Copiar');

		expect(onError).toHaveBeenCalledWith(failure);
		expect(onCopied).not.toHaveBeenCalled();
		expect(
			screen.getByRole('button', { name: 'No se pudo copiar' }),
		).toHaveAttribute('data-state', 'failed');
		expect(screen.getByRole('status')).toHaveTextContent(
			'No se pudo copiar',
		);
	});

	test('still says it copied when the onCopied given throws: no failure of the clipboard', async () => {
		const onError = vi.fn();
		const { result } = renderHook(() =>
			useCopyButton({
				onError,
				timeout: 2000,
				value: 'abc',
				onCopied: () => {
					throw new Error('boom');
				},
			}),
		);

		await act(async () => {
			await expect(result.current.copy()).rejects.toThrow('boom');
		});

		expect(result.current.state).toBe('copied');
		expect(onError).not.toHaveBeenCalled();
	});

	test('fails in words where the browser has no clipboard', async () => {
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: undefined,
		});
		const onError = vi.fn();

		render(<CopyButton onError={onError} value='folio' />);
		await press('Copiar');

		expect(onError).toHaveBeenCalledOnce();
		expect(
			screen.getByRole('button', { name: 'No se pudo copiar' }),
		).toBeVisible();
	});

	test('shows its text when it is not an icon alone, with the texts given', async () => {
		render(
			<CopyButton
				iconOnly={false}
				labels={{ copied: undefined, copy: 'Copiar RUT' }}
				value='12345678-5'
			/>,
		);

		expect(
			screen.getByRole('button', { name: 'Copiar RUT' }),
		).toHaveTextContent('Copiar RUT');

		await press('Copiar RUT');

		expect(
			screen.getByRole('button', { name: 'Copiado' }),
		).toHaveTextContent('Copiado');
	});

	test('runs the onClick given first, and copies nothing when it prevents the default', async () => {
		const onClick = vi.fn((event: { preventDefault: () => void }) =>
			event.preventDefault(),
		);

		render(<CopyButton onClick={onClick} value='folio' />);
		await press('Copiar');

		expect(onClick).toHaveBeenCalledOnce();
		expect(clipboard.writeText).not.toHaveBeenCalled();
	});
});
