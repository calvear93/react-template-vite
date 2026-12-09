import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { FilterPanel, type FilterPanelProps } from './FilterPanel.tsx';

inChile();

const renderPanel = (props: Partial<FilterPanelProps> = {}) => {
	const applied: Record<string, FormDataEntryValue>[] = [];

	render(
		<FilterPanel
			aria-label='Filtros'
			foldBelow={0}
			onSubmit={(data) => applied.push(Object.fromEntries(data))}
			{...props}
		>
			<input aria-label='Buscar' name='q' type='search' />
		</FilterPanel>,
	);

	return applied;
};

const clearButton = () =>
	screen.getByRole('button', { name: 'Limpiar filtros' });

describe(FilterPanel, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('is a card around the filters, with no footer when it has nothing to show', () => {
		renderPanel({ autoSubmit: true });

		expect(
			screen.getByRole('search', { name: 'Filtros' }),
		).toBeInTheDocument();
		expect(screen.queryByRole('button')).not.toBeInTheDocument();
	});

	test('draws «Limpiar filtros» as an icon by default, named and with a tooltip', () => {
		renderPanel({ activeCount: 1, onClear: vi.fn() });

		const button = clearButton();

		expect(button).toHaveAttribute('title', 'Limpiar filtros');
	});

	test.each(['icon-text', 'text'] as const)(
		'draws «Limpiar filtros» as %s',
		(clearDisplay) => {
			renderPanel({ activeCount: 1, clearDisplay, onClear: vi.fn() });

			const button = clearButton();

			expect(button).toHaveTextContent('Limpiar filtros');
			expect(button).not.toHaveAttribute('title');
		},
	);

	test('clears every filter through onClear, and only while one is active', async () => {
		const onClear = vi.fn();

		renderPanel({ activeCount: 0, onClear });

		expect(clearButton()).toBeDisabled();

		cleanup();
		renderPanel({ activeCount: 2, onClear });
		await userEvent.click(clearButton());

		expect(onClear).toHaveBeenCalledExactlyOnceWith(
			screen.getByRole('search', { name: 'Filtros' }),
		);
	});

	test('shows «Aplicar filtros» unless the filters apply by themselves, and it submits them', async () => {
		const applied = renderPanel();

		await userEvent.type(
			screen.getByRole('searchbox', { name: 'Buscar' }),
			'ACH',
		);
		await userEvent.click(
			screen.getByRole('button', { name: 'Aplicar filtros' }),
		);

		expect(applied).toStrictEqual([{ q: 'ACH' }]);

		cleanup();
		renderPanel({ autoSubmit: true });

		expect(
			screen.queryByRole('button', { name: 'Aplicar filtros' }),
		).not.toBeInTheDocument();
	});

	test('takes its texts and a note at the left of the footer', () => {
		renderPanel({
			activeCount: 1,
			clearDisplay: 'text',
			footer: <span>Filtro predeterminado aplicado</span>,
			labels: { applyAll: 'Buscar', clearAll: 'Borrar todo' },
			onClear: vi.fn(),
			showApply: true,
		});

		expect(
			screen.getByText('Filtro predeterminado aplicado'),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Borrar todo' }),
		).toBeEnabled();
		expect(screen.getByRole('button', { name: 'Buscar' })).toHaveAttribute(
			'type',
			'submit',
		);
	});
});
