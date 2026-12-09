import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockAnimations } from '../../__mocks__/animations.mock.ts';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Dialog, type DialogProps } from './Dialog.tsx';

inChile();

const Harness = ({
	onOpenChange,
	...props
}: Partial<DialogProps> & { onOpenChange?: (open: boolean) => void }) => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<>
			<button onClick={() => setIsOpen(true)} type='button'>
				Abrir
			</button>
			<Dialog
				onOpenChange={(open) => {
					onOpenChange?.(open);
					setIsOpen(open);
				}}
				open={isOpen}
				title='Detalle del folio'
				{...props}
			/>
		</>
	);
};

const open = () =>
	userEvent.click(screen.getByRole('button', { name: 'Abrir' }));

describe(Dialog, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('renders nothing while it is closed', () => {
		render(<Harness />);

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('opens as a modal dialog named by its title and described by its description', async () => {
		render(
			<Harness
				className='extra'
				description='Emitido el 02-11-2026'
				footer={<button type='button'>Entendido</button>}
			>
				Contenido
			</Harness>,
		);

		await open();

		const dialog = screen.getByRole('dialog', {
			name: 'Detalle del folio',
		});

		expect(dialog).toHaveAttribute('open');
		expect(dialog).toHaveAccessibleDescription('Emitido el 02-11-2026');
		expect(
			within(dialog).getByRole('heading', { level: 2 }),
		).toHaveTextContent('Detalle del folio');
		expect(within(dialog).getByText('Contenido')).toBeInTheDocument();
		expect(
			within(dialog).getByRole('button', { name: 'Entendido' }),
		).toBeInTheDocument();
	});

	test.each(['sm', 'md', 'lg'] as const)(
		'puts the focus on its first field and gives it back when it closes (%s)',
		async (size) => {
			render(
				<Harness size={size}>
					<input aria-label='Nombre' />
				</Harness>,
			);

			await open();

			expect(
				screen.getByRole('textbox', { name: 'Nombre' }),
			).toHaveFocus();

			await userEvent.click(
				screen.getByRole('button', { name: 'Cerrar' }),
			);

			expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
			expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus();
		},
	);

	test('takes the focus itself when it has no field', async () => {
		render(<Harness>Solo texto</Harness>);

		await open();

		expect(screen.getByRole('dialog')).toHaveFocus();
	});

	test('asks to close with Escape', async () => {
		const onOpenChange = vi.fn();

		render(<Harness onOpenChange={onOpenChange} />);

		await open();
		await userEvent.keyboard('{Escape}');

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	test('asks to close when the browser requests it or closes it', async () => {
		const onOpenChange = vi.fn();

		render(<Harness onOpenChange={onOpenChange} />);

		await open();

		const cancel = new Event('cancel', { cancelable: true });

		screen.getByRole('dialog').dispatchEvent(cancel);

		expect(cancel.defaultPrevented).toBe(true);
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});

	test('asks to close from its veil, unless told not to', async () => {
		const onOpenChange = vi.fn();
		const { rerender } = render(
			<Dialog onOpenChange={onOpenChange} open title='Aviso' />,
		);

		await userEvent.click(screen.getByRole('dialog'));

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);

		rerender(
			<Dialog
				dismissOnVeil={false}
				onOpenChange={onOpenChange}
				open
				title='Aviso'
			/>,
		);

		await userEvent.click(screen.getByRole('dialog'));

		expect(onOpenChange).toHaveBeenCalledOnce();
	});

	test('stays open when a press that started inside ends on its veil', async () => {
		const onOpenChange = vi.fn();

		render(
			<Dialog onOpenChange={onOpenChange} open title='Aviso'>
				<p>Texto que alguien selecciona</p>
			</Dialog>,
		);

		// a text selection dragged out of the panel: the click lands on the veil
		await userEvent.pointer([
			{
				keys: '[MouseLeft>]',
				target: screen.getByText('Texto que alguien selecciona'),
			},
			{ keys: '[/MouseLeft]', target: screen.getByRole('dialog') },
		]);

		expect(onOpenChange).not.toHaveBeenCalled();
	});

	test('cannot be closed while it is locked, even by the browser', async () => {
		const onOpenChange = vi.fn();

		render(
			<Dialog
				locked
				onOpenChange={onOpenChange}
				open
				title='Guardando'
			/>,
		);

		const dialog = screen.getByRole<HTMLDialogElement>('dialog');

		await userEvent.keyboard('{Escape}');
		await userEvent.click(screen.getByRole('dialog'));

		expect(screen.getByRole('button', { name: 'Cerrar' })).toBeDisabled();

		dialog.close();
		dialog.dispatchEvent(new Event('close'));

		expect(dialog).toHaveAttribute('open');
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	test('stays open when it is mounted already open, its effects run twice', () => {
		const onOpenChange = vi.fn();

		// StrictMode mounts, unmounts and mounts again: the close of that clean-up is its own
		render(
			<StrictMode>
				<Dialog onOpenChange={onOpenChange} open title='Aviso' />
			</StrictMode>,
		);

		expect(screen.getByRole('dialog')).toHaveAttribute('open');
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	test('tells its parent when the browser closed it', () => {
		const onOpenChange = vi.fn();

		render(<Dialog onOpenChange={onOpenChange} open title='Aviso' />);

		// as the browser does: the dialog is closed, and then it says so
		screen.getByRole<HTMLDialogElement>('dialog').close();

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});

	describe('where a dialog says it closed later, as a browser does', () => {
		// happy-dom fires `close` inside close(); a browser queues it: the dialog is closed
		// first, and says so once the code that closed it has ended
		const deferClose = () => {
			const closed: HTMLDialogElement[] = [];

			vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(
				function close(this: HTMLDialogElement) {
					this.removeAttribute('open');
					closed.push(this);
				},
			);

			return () =>
				act(() => {
					for (const dialog of closed.splice(0))
						dialog.dispatchEvent(new Event('close'));
				});
		};

		afterEach(() => vi.restoreAllMocks());

		test('stays open when it is mounted already open, its effects run twice', () => {
			const sayClosed = deferClose();
			const onOpenChange = vi.fn();

			render(
				<StrictMode>
					<Dialog onOpenChange={onOpenChange} open title='Aviso' />
				</StrictMode>,
			);
			sayClosed();

			expect(screen.getByRole('dialog')).toHaveAttribute('open');
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		test('tells its parent once of a close it asked for, not again when the dialog says so', async () => {
			const sayClosed = deferClose();
			const onOpenChange = vi.fn();

			render(<Harness onOpenChange={onOpenChange} />);
			await open();
			await userEvent.keyboard('{Escape}');
			sayClosed();

			expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
			expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
		});

		test('does not show again a locked dialog its parent closed', () => {
			const sayClosed = deferClose();
			const onOpenChange = vi.fn();
			const { rerender } = render(
				<Dialog
					locked
					onOpenChange={onOpenChange}
					open
					title='Aviso'
				/>,
			);
			const dialog = screen.getByRole<HTMLDialogElement>('dialog');
			const showModal = vi.spyOn(dialog, 'showModal');

			rerender(
				<Dialog
					locked
					onOpenChange={onOpenChange}
					open={false}
					title='Aviso'
				/>,
			);
			sayClosed();

			expect(showModal).not.toHaveBeenCalled();
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(dialog).not.toBeInTheDocument();
		});

		test('still tells its parent when the browser closed it', () => {
			const sayClosed = deferClose();
			const onOpenChange = vi.fn();

			render(<Dialog onOpenChange={onOpenChange} open title='Aviso' />);
			screen.getByRole<HTMLDialogElement>('dialog').close();

			expect(onOpenChange).not.toHaveBeenCalled();

			sayClosed();

			expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
		});

		test('does not take for its own the close of the browser that follows one that never said so', () => {
			const sayClosed = deferClose();
			const onOpenChange = vi.fn();
			const view = (isOpen: boolean) => (
				<Dialog
					onOpenChange={onOpenChange}
					open={isOpen}
					title='Aviso'
				/>
			);
			const { rerender } = render(view(true));

			// closed by its parent: the dialog leaves the page before it can say it closed
			rerender(view(false));
			rerender(view(true));
			sayClosed();

			// the browser closes the new one: that is told
			screen.getByRole<HTMLDialogElement>('dialog').close();
			sayClosed();

			expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
		});
	});

	test('calls the close and cancel handlers it is given, besides its own', () => {
		const onCancel = vi.fn();
		const onClose = vi.fn();
		const onOpenChange = vi.fn();

		render(
			<Dialog
				onCancel={onCancel}
				onClose={onClose}
				onOpenChange={onOpenChange}
				open
				title='Aviso'
			/>,
		);

		const dialog = screen.getByRole<HTMLDialogElement>('dialog');

		act(() => {
			dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
		});

		expect(onCancel).toHaveBeenCalledOnce();
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);

		act(() => dialog.close());

		expect(onClose).toHaveBeenCalledOnce();
	});

	test('leaves Escape to what handled it inside, and runs its own key handler', async () => {
		const onOpenChange = vi.fn();
		const onKeyDown = vi.fn();

		render(
			<Dialog
				onKeyDown={onKeyDown}
				onOpenChange={onOpenChange}
				open
				title='Aviso'
			>
				<input
					aria-label='Buscar'
					onKeyDown={(event) => event.preventDefault()}
				/>
			</Dialog>,
		);

		await userEvent.keyboard('{Escape}');

		expect(onKeyDown).toHaveBeenCalledOnce();
		expect(onOpenChange).not.toHaveBeenCalled();
	});
	test('stays for the moment its way out takes, then gives the focus back', async () => {
		const animations = mockAnimations();

		render(<Harness />);
		await open();
		await userEvent.keyboard('{Escape}');

		const dialog = screen.getByRole('dialog');

		expect(dialog).toHaveAttribute('data-leaving');
		// still modal: the focus has not gone back yet
		expect(screen.getByRole('button', { name: 'Abrir' })).not.toHaveFocus();

		await act(() => animations.finish());

		expect(dialog).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus();
	});

	test('opened from another on its way out, gives the focus back to what opened the first', async () => {
		const animations = mockAnimations();

		const Chain = () => {
			const [step, setStep] = useState<'first' | 'none' | 'second'>(
				'none',
			);

			return (
				<>
					<button onClick={() => setStep('first')} type='button'>
						Abrir
					</button>
					<Dialog
						onOpenChange={() => setStep('none')}
						open={step === 'first'}
						title='Revisar'
					>
						<button onClick={() => setStep('second')} type='button'>
							Seguir
						</button>
					</Dialog>
					<Dialog
						onOpenChange={() => setStep('none')}
						open={step === 'second'}
						title='Detalle'
					/>
				</>
			);
		};

		render(<Chain />);
		await open();
		await userEvent.click(screen.getByRole('button', { name: 'Seguir' }));
		await act(() => animations.finish());
		await userEvent.keyboard('{Escape}');
		await act(() => animations.finish());

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Abrir' })).toHaveFocus();
	});

	test.each([
		{ expected: 'Cerrar', labels: undefined },
		{ expected: 'Cerrar', labels: { close: undefined } },
		{ expected: 'Cerrar detalle', labels: { close: 'Cerrar detalle' } },
	])('names its close button «$expected»', async ({ expected, labels }) => {
		const onOpenChange = vi.fn();

		render(
			<Dialog
				labels={labels}
				onOpenChange={onOpenChange}
				open
				title='Detalle'
			/>,
		);

		await userEvent.click(screen.getByRole('button', { name: expected }));

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});
});
