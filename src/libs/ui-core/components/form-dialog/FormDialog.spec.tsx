import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { UiProvider } from '../../theme/Ui.provider.tsx';
import { FormDialog, type FormDialogProps } from './FormDialog.tsx';

inChile();

describe(FormDialog, () => {
	const renderForm = (onSubmit: (data: FormData) => Promise<unknown>) => {
		const onOpenChange = vi.fn();

		render(
			<FormDialog
				errorTitle='No se agregó el trabajador'
				formProps={{ 'aria-label': 'Trabajador' }}
				onOpenChange={onOpenChange}
				onSubmit={onSubmit}
				open
				submitLabel='Agregar trabajador'
				title='Agregar trabajador'
			>
				<input aria-label='Nombre' name='name' />
			</FormDialog>,
		);

		return onOpenChange;
	};

	// hooks
	afterEach(cleanup);

	// tests
	test('sends the data of its form and closes when it is saved', async () => {
		const onSubmit = vi.fn<(data: FormData) => Promise<void>>(async () => {
			// saved
		});
		const onOpenChange = renderForm(onSubmit);

		await userEvent.type(
			screen.getByRole('textbox', { name: 'Nombre' }),
			'Ana',
		);
		await userEvent.click(
			screen.getByRole('button', { name: 'Agregar trabajador' }),
		);

		expect(onSubmit.mock.calls[0][0].get('name')).toBe('Ana');
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	test('cannot be closed while it saves, and its button is busy', async () => {
		const saving = Promise.withResolvers<undefined>();
		const onOpenChange = renderForm(() => saving.promise);

		await userEvent.click(
			screen.getByRole('button', { name: 'Agregar trabajador' }),
		);

		expect(
			screen.getByRole('button', { name: 'Agregar trabajador' }),
		).toHaveAttribute('aria-busy', 'true');
		expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();

		await userEvent.keyboard('{Escape}');

		expect(onOpenChange).not.toHaveBeenCalled();

		saving.resolve(undefined);

		await vi.waitFor(() =>
			expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false),
		);
	});

	test('shows the error inside and stays open, keeping what was typed', async () => {
		const onOpenChange = renderForm(() =>
			Promise.reject(new Error('El RUT ya está registrado')),
		);

		await userEvent.type(
			screen.getByRole('textbox', { name: 'Nombre' }),
			'Ana',
		);
		await userEvent.click(
			screen.getByRole('button', { name: 'Agregar trabajador' }),
		);

		await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
			'No se agregó el trabajadorEl RUT ya está registrado',
		);
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveValue(
			'Ana',
		);
		// the save ends right after its error shows: the form unlocks then
		await vi.waitFor(() =>
			expect(
				screen.getByRole('button', { name: 'Cancelar' }),
			).toBeEnabled(),
		);
	});

	test('cancels from its button', async () => {
		const onOpenChange = renderForm(vi.fn());

		await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});

	test('closes without asking while nothing changed', async () => {
		const onOpenChange = renderForm(vi.fn());

		await userEvent.keyboard('{Escape}');

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
	});
});

/** A FormDialog that follows what was typed, as an app does. */
const Editor = ({
	onOpenChange,
	...props
}: Partial<FormDialogProps> & { onOpenChange: (open: boolean) => void }) => {
	const [name, setName] = useState('Ana');

	return (
		<FormDialog
			isDirty={name !== 'Ana'}
			onOpenChange={onOpenChange}
			onSubmit={vi.fn(() => Promise.resolve())}
			open
			title='Editar trabajador'
			{...props}
		>
			<input
				aria-label='Nombre'
				name='name'
				onChange={(event) => setName(event.target.value)}
				value={name}
			/>
		</FormDialog>
	);
};

const withProvider = (node: ReactNode) => <UiProvider>{node}</UiProvider>;

describe('FormDialog with changes', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('asks before dropping them, and stays when the answer is to keep editing', async () => {
		const onOpenChange = vi.fn();

		render(withProvider(<Editor onOpenChange={onOpenChange} />));
		await userEvent.type(
			screen.getByRole('textbox', { name: 'Nombre' }),
			' María',
		);
		await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

		const question = await screen.findByRole('alertdialog', {
			name: '¿Descartar los cambios?',
		});

		expect(question).toHaveTextContent(
			'Lo que escribió en este formulario no se guardará.',
		);

		await userEvent.click(
			within(question).getByRole('button', { name: 'Seguir editando' }),
		);

		expect(onOpenChange).not.toHaveBeenCalled();
		expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveValue(
			'Ana María',
		);
	});

	test('closes once the person drops them', async () => {
		const onOpenChange = vi.fn();

		render(withProvider(<Editor onOpenChange={onOpenChange} />));
		await userEvent.type(
			screen.getByRole('textbox', { name: 'Nombre' }),
			' María',
		);
		await userEvent.keyboard('{Escape}');
		await userEvent.click(
			within(
				await screen.findByRole('alertdialog', {
					name: '¿Descartar los cambios?',
				}),
			).getByRole('button', { name: 'Descartar cambios' }),
		);

		await vi.waitFor(() =>
			expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false),
		);
	});

	test('saves and closes without asking', async () => {
		const onOpenChange = vi.fn();

		render(withProvider(<Editor onOpenChange={onOpenChange} />));
		await userEvent.type(
			screen.getByRole('textbox', { name: 'Nombre' }),
			' María',
		);
		await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

		await vi.waitFor(() =>
			expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false),
		);
		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
	});
});

describe('FormDialog with data to load', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('waits for it: a loader instead of the fields, and no save', () => {
		render(<Editor load={{ isLoading: true }} onOpenChange={vi.fn()} />);

		expect(screen.getByRole('status')).toHaveTextContent('Cargando');
		expect(
			screen.queryByRole('textbox', { name: 'Nombre' }),
		).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled();
	});

	test('shows the error it failed with, and retries', async () => {
		const onRetry = vi.fn();

		render(
			<Editor
				load={{ error: new Error('Sin conexión'), onRetry }}
				onOpenChange={vi.fn()}
			/>,
		);

		expect(screen.getByRole('alert')).toHaveTextContent('Sin conexión');

		await userEvent.click(
			screen.getByRole('button', { name: 'Reintentar' }),
		);

		expect(onRetry).toHaveBeenCalledOnce();
		expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
	});

	test('shows the fields and saves once the data is there', () => {
		render(<Editor load={{ isLoading: false }} onOpenChange={vi.fn()} />);

		expect(
			screen.getByRole('textbox', { name: 'Nombre' }),
		).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled();
	});

	test('names «Cancelar» and its close button with the texts given', async () => {
		const onOpenChange = vi.fn();

		render(
			<FormDialog
				labels={{ cancel: 'Volver', close: 'Cerrar formulario' }}
				onOpenChange={onOpenChange}
				onSubmit={vi.fn()}
				open
				title='Agregar trabajador'
			>
				<input aria-label='Nombre' name='name' />
			</FormDialog>,
		);

		expect(
			screen.getByRole('button', { name: 'Cerrar formulario' }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: 'Cancelar' }),
		).not.toBeInTheDocument();

		await userEvent.click(screen.getByRole('button', { name: 'Volver' }));

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});
});
