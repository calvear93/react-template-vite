import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Stepper } from './Stepper.tsx';

inChile();

const STEPS = [
	{ state: 'done', title: 'Datos del trabajador' },
	{ description: 'Qué pasó y dónde', title: 'Descripción' },
	{ state: 'error', title: 'Documentos' },
	{ state: 'disabled', title: 'Envío' },
] as const;

describe(Stepper, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('says the progress in words', () => {
		render(
			<Stepper
				className='extra'
				current={1}
				data-testid='stepper'
				steps={STEPS}
			/>,
		);

		expect(
			screen.getByText('Paso 2 de 4: Descripción'),
		).toBeInTheDocument();
		expect(screen.getByTestId('stepper')).toHaveClass('extra');
	});

	test.each(['horizontal', 'vertical'] as const)(
		'lists its steps in order, each with its number or its glyph and its state in words (%s)',
		(orientation) => {
			render(
				<Stepper current={1} orientation={orientation} steps={STEPS} />,
			);

			expect(
				screen.getAllByRole('listitem').map((step) => step.textContent),
			).toStrictEqual([
				'Datos del trabajador (Completado)',
				'2DescripciónQué pasó y dónde',
				'Documentos (Con error)',
				'4Envío (No disponible)',
			]);
		},
	);

	test('marks only the step in progress as current', () => {
		render(<Stepper current={2} steps={STEPS} />);

		expect(
			screen
				.getAllByRole('listitem')
				.map((step) => step.getAttribute('aria-current')),
		).toStrictEqual([null, null, 'step', null]);
	});

	test('shows only the summary when compact', () => {
		render(<Stepper compact current={0} steps={STEPS} />);

		expect(
			screen.getByText('Paso 1 de 4: Datos del trabajador'),
		).toBeInTheDocument();
		expect(screen.queryByRole('list')).not.toBeInTheDocument();
	});

	test('adapts by itself when horizontal: its summary once and its list, both there for the stylesheet to choose', () => {
		render(<Stepper current={1} data-testid='stepper' steps={STEPS} />);

		// a narrow container hides the list (a container query): the summary alone says the progress
		expect(screen.getByTestId('stepper')).toHaveAttribute(
			'data-compact',
			'auto',
		);
		expect(screen.getAllByText(/^Paso 2 de 4/u)).toHaveLength(1);
		expect(screen.getAllByRole('list')).toHaveLength(1);
	});

	test('never hides the list of a vertical one, and says when it is compact because it was asked', () => {
		const { rerender } = render(
			<Stepper
				current={1}
				data-testid='stepper'
				orientation='vertical'
				steps={STEPS}
			/>,
		);

		expect(screen.getByTestId('stepper')).not.toHaveAttribute(
			'data-compact',
		);

		rerender(
			<Stepper compact current={1} data-testid='stepper' steps={STEPS} />,
		);

		expect(screen.getByTestId('stepper')).toHaveAttribute(
			'data-compact',
			'always',
		);
	});

	test('says the progress and the states with the words given', () => {
		render(
			<Stepper
				current={0}
				labels={{ done: 'Listo' }}
				steps={STEPS}
				summary={(current, total) => `Etapa ${current}/${total}`}
			/>,
		);

		expect(screen.getByText('Etapa 1/4')).toBeInTheDocument();
		expect(screen.getAllByRole('listitem')[0]).toHaveTextContent(
			'Datos del trabajador (Listo)',
		);
	});

	test('has no buttons unless a step can be selected', () => {
		render(<Stepper current={1} steps={STEPS} />);

		expect(screen.queryByRole('button')).not.toBeInTheDocument();
	});

	test('makes a step with `onSelect` a button that calls it, never the current one', async () => {
		const onSelect = vi.fn();

		render(
			<Stepper
				current={1}
				steps={STEPS.map((step) => ({ ...step, onSelect }))}
			/>,
		);

		const done = screen.getByRole('button', {
			name: 'Datos del trabajador (Completado)',
		});

		expect(done).toHaveAttribute('type', 'button');
		expect(
			screen.getAllByRole('listitem').map((step) => step.textContent),
		).toStrictEqual([
			'Datos del trabajador (Completado)',
			'2DescripciónQué pasó y dónde',
			'Documentos (Con error)',
			'4Envío (No disponible)',
		]);
		// the current step and a disabled one are not buttons
		expect(screen.getAllByRole('button')).toHaveLength(2);

		await userEvent.click(done);

		expect(onSelect).toHaveBeenCalledOnce();
	});

	test('keeps its summary even when the current step does not exist', () => {
		render(<Stepper current={9} steps={STEPS} />);

		expect(screen.getByText('Paso 10 de 4:')).toBeInTheDocument();
	});
});
