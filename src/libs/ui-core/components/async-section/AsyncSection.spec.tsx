import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { AsyncSection } from './AsyncSection.tsx';

inChile();

const section = () => screen.getByTestId('section');

describe(AsyncSection, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('shows its content once the data is there', () => {
		render(
			<AsyncSection data-testid='section'>
				<p>Licencia 2026-0042</p>
			</AsyncSection>,
		);

		expect(screen.getByText('Licencia 2026-0042')).toBeInTheDocument();
		expect(section()).toHaveAttribute('data-status', 'ready');
		expect(section()).not.toHaveAttribute('aria-busy');
	});

	test('is busy while it loads, its content not mounted yet', () => {
		render(
			<AsyncSection
				data-testid='section'
				isLoading
				labels={{ loading: 'Cargando licencias' }}
			>
				<p>Licencia 2026-0042</p>
			</AsyncSection>,
		);

		expect(section()).toHaveAttribute('aria-busy', 'true');
		expect(section()).toHaveAttribute('data-status', 'loading');
		expect(screen.getByRole('status')).toHaveTextContent(
			'Cargando licencias',
		);
		expect(
			screen.queryByText('Licencia 2026-0042'),
		).not.toBeInTheDocument();
	});

	test.each(['spinner', 'skeleton'] as const)(
		'loads with a %s that says it is loading',
		(loader) => {
			render(<AsyncSection isLoading loader={loader} />);

			expect(screen.getByRole('status')).toHaveTextContent('Cargando');
		},
	);

	test('shows what it is given while it loads instead of its loader', () => {
		render(
			<AsyncSection fallback={<p>Buscando el episodio…</p>} isLoading />,
		);

		expect(screen.getByText('Buscando el episodio…')).toBeInTheDocument();
	});

	test('shows the error over the loading, without a retry when there is none', () => {
		render(
			<AsyncSection
				error={new Error('El servicio no responde')}
				isLoading
			/>,
		);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'No se pudieron cargar los datosEl servicio no responde',
		);
		expect(screen.queryByRole('button')).not.toBeInTheDocument();
	});

	test('retries from the error, busy until the retry settles', async () => {
		const loading = Promise.withResolvers<undefined>();
		const onRetry = vi.fn(() => loading.promise);

		render(<AsyncSection onRetry={onRetry} status='error' />);

		await userEvent.click(
			screen.getByRole('button', { name: 'Reintentar' }),
		);

		expect(onRetry).toHaveBeenCalledOnce();
		expect(
			screen.getByRole('button', { name: 'Reintentar' }),
		).toHaveAttribute('aria-busy', 'true');

		await act(async () => {
			loading.reject(new Error('Otra vez'));
			await Promise.allSettled([loading.promise]);
		});

		expect(
			screen.getByRole('button', { name: 'Reintentar' }),
		).not.toHaveAttribute('aria-busy');
	});

	test('shows its empty state, the default or the one given', () => {
		render(<AsyncSection isEmpty />);

		expect(
			screen.getByRole('heading', { name: 'No hay registros' }),
		).toBeInTheDocument();

		cleanup();
		render(
			<AsyncSection empty={<p>Sin licencias en el período</p>} isEmpty />,
		);

		expect(
			screen.getByText('Sin licencias en el período'),
		).toBeInTheDocument();
	});

	test('passes its class, its ref and the native props to its root', () => {
		const ref = createRef<HTMLDivElement>();

		render(
			<AsyncSection
				aria-label='Licencias'
				className='extra'
				data-testid='section'
				ref={ref}
			/>,
		);

		expect(section()).toHaveClass('extra');
		expect(section()).toHaveAttribute('aria-label', 'Licencias');
		expect(ref.current).toBe(section());
	});
});
