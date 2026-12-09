import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Wizard, type WizardProps, type WizardStep } from './Wizard.tsx';

inChile();

const WORKER = 'Datos del trabajador';

const STEPS: WizardStep[] = [
	{
		content: <input aria-label='RUT' name='rut' />,
		description: 'Quién pide el reembolso.',
		title: WORKER,
	},
	{
		content: <input aria-label='Monto' name='amount' />,
		title: 'Gastos',
	},
	{ content: <p>Revise antes de enviar.</p>, title: 'Revisión' },
];

const renderWizard = (props: Partial<WizardProps> = {}) => {
	const onSubmit = vi.fn();

	render(<Wizard onSubmit={onSubmit} steps={STEPS} {...props} />);

	return onSubmit;
};

const heading = () => screen.getByRole('heading', { level: 2 });
const next = () => screen.getByRole('button', { name: 'Siguiente' });

describe(Wizard, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('starts at its first step: the Stepper and its heading', () => {
		renderWizard();

		expect(screen.getByText(`Paso 1 de 3: ${WORKER}`)).toBeVisible();
		expect(heading()).toHaveTextContent(WORKER);
		expect(screen.getByText('Quién pide el reembolso.')).toBeVisible();
		expect(heading()).not.toHaveFocus();
	});

	test('lets its Stepper adapt to a narrow form: the summary once, and the list for a wide one', () => {
		renderWizard();

		// which of them shows is the Stepper's own (a container query): both are there
		expect(screen.getAllByText(/^Paso 1 de 3/u)).toHaveLength(1);
		expect(screen.getAllByRole('list')).toHaveLength(1);
	});

	test('shows only the fields of its step, and no «Atrás» on the first', () => {
		renderWizard();

		expect(screen.getByRole('textbox', { name: 'RUT' })).toBeVisible();
		expect(
			screen.queryByRole('textbox', { name: 'Monto' }),
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: 'Atrás' }),
		).not.toBeInTheDocument();
	});

	test('goes on: the heading of the next step takes the focus, the step passed is done', async () => {
		renderWizard();

		await userEvent.click(next());

		expect(heading()).toHaveTextContent('Gastos');
		expect(heading()).toHaveFocus();
		expect(screen.getByText('Paso 2 de 3: Gastos')).toBeInTheDocument();
		expect(screen.getByText(/\(Completado\)/u)).toBeInTheDocument();
	});

	test('goes back with what was typed kept, the focus on its heading', async () => {
		renderWizard();

		await userEvent.type(
			screen.getByRole('textbox', { name: 'RUT' }),
			'12345678-5',
		);
		await userEvent.click(next());
		await userEvent.click(screen.getByRole('button', { name: 'Atrás' }));

		expect(heading()).toHaveTextContent(WORKER);
		expect(heading()).toHaveFocus();
		expect(screen.getByRole('textbox', { name: 'RUT' })).toHaveValue(
			'12345678-5',
		);
	});

	test('stays on a step whose check says no', async () => {
		const onNext = vi.fn((_data: FormData) => Promise.resolve(false));

		renderWizard({ steps: [{ ...STEPS[0], onNext }, ...STEPS.slice(1)] });

		await userEvent.type(
			screen.getByRole('textbox', { name: 'RUT' }),
			'1-9',
		);
		await userEvent.click(next());

		expect(onNext.mock.calls[0][0].get('rut')).toBe('1-9');
		expect(heading()).toHaveTextContent(WORKER);
	});

	test('goes on with Enter in a field', async () => {
		renderWizard();

		await userEvent.type(
			screen.getByRole('textbox', { name: 'RUT' }),
			'1-9{Enter}',
		);

		expect(heading()).toHaveTextContent('Gastos');
	});

	test('is busy while a check runs', async () => {
		const checking = Promise.withResolvers<undefined>();

		renderWizard({
			steps: [
				{ ...STEPS[0], onNext: () => checking.promise },
				...STEPS.slice(1),
			],
		});

		await userEvent.click(next());

		expect(next()).toHaveAttribute('aria-busy', 'true');

		// a second press while it runs does nothing more
		await userEvent.click(next());
		checking.resolve(undefined);

		await vi.waitFor(() => expect(heading()).toHaveTextContent('Gastos'));
		expect(next()).not.toHaveAttribute('aria-busy');
	});

	test('shows what a check threw and stays, until it is tried again', async () => {
		const onNext = vi
			.fn()
			.mockRejectedValueOnce(new Error('El RUT no está afiliado'))
			.mockResolvedValueOnce(undefined);

		renderWizard({ steps: [{ ...STEPS[0], onNext }, ...STEPS.slice(1)] });

		await userEvent.click(next());

		await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
			'No se pudo continuarEl RUT no está afiliado',
		);
		expect(heading()).toHaveTextContent(WORKER);

		await userEvent.click(next());

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
		expect(heading()).toHaveTextContent('Gastos');
	});

	test('sends the whole form from its last step', async () => {
		const onSubmit = renderWizard({ defaultStep: 0 });

		await userEvent.type(
			screen.getByRole('textbox', { name: 'RUT' }),
			'1-9',
		);
		await userEvent.click(next());
		await userEvent.type(
			screen.getByRole('textbox', { name: 'Monto' }),
			'45000',
		);
		await userEvent.click(next());
		await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));

		const data = onSubmit.mock.calls[0][0] as FormData;

		expect(data.get('rut')).toBe('1-9');
		expect(data.get('amount')).toBe('45000');
	});

	test('takes the step from its parent when controlled', async () => {
		const Controlled = () => {
			const [step, setStep] = useState(1);

			return (
				<>
					<output aria-label='Paso'>{step}</output>
					<Wizard
						onStepChange={setStep}
						onSubmit={vi.fn()}
						step={step}
						steps={STEPS}
					/>
				</>
			);
		};

		render(
			<StrictMode>
				<Controlled />
			</StrictMode>,
		);

		expect(heading()).toHaveTextContent('Gastos');
		expect(heading()).not.toHaveFocus();

		await userEvent.click(next());

		expect(screen.getByRole('status', { name: 'Paso' })).toHaveTextContent(
			'2',
		);
		expect(heading()).toHaveTextContent('Revisión');
	});

	test('puts its own actions, its status and its texts in the bar', () => {
		renderWizard({
			defaultStep: 2,
			labels: { submit: 'Enviar solicitud' },
			secondary: <button type='button'>Guardar borrador</button>,
			status: 'Borrador guardado a las 10:42',
		});

		const bar = screen.getByRole('group', { name: 'Acciones' });

		expect(bar).toHaveTextContent('Borrador guardado a las 10:42');
		expect(
			screen.getByRole('button', { name: 'Guardar borrador' }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Enviar solicitud' }),
		).toHaveAttribute('type', 'submit');
	});

	test('has no steps to jump to unless it allows it', async () => {
		renderWizard();

		await userEvent.click(next());

		expect(
			screen.queryByRole('button', { name: /^Datos del trabajador/u }),
		).not.toBeInTheDocument();
	});

	test('jumps back to a step passed and forward to one reached, the focus on its heading', async () => {
		renderWizard({ allowStepJump: true });

		// nothing reached ahead yet, and the step in progress is not a button
		expect(
			screen.queryByRole('button', { name: /^Gastos/u }),
		).not.toBeInTheDocument();

		await userEvent.click(next());
		await userEvent.click(next());
		await userEvent.click(
			screen.getByRole('button', { name: /^Datos del trabajador/u }),
		);

		expect(heading()).toHaveTextContent(WORKER);
		expect(heading()).toHaveFocus();

		await userEvent.click(screen.getByRole('button', { name: /^Gastos/u }));

		expect(heading()).toHaveTextContent('Gastos');
		expect(heading()).toHaveFocus();
	});

	test('runs the check of every step on the way forward, and stops at one that says no', async () => {
		const checkWorker = vi.fn();
		const checkAmount = vi.fn<(data: FormData) => unknown>();

		renderWizard({
			allowStepJump: true,
			steps: [
				{ ...STEPS[0], onNext: checkWorker },
				{ ...STEPS[1], onNext: checkAmount },
				STEPS[2],
			],
		});

		await userEvent.click(next());
		await userEvent.click(next());
		await userEvent.click(
			screen.getByRole('button', { name: /^Datos del trabajador/u }),
		);
		checkAmount.mockReturnValue(false);
		await userEvent.click(
			screen.getByRole('button', { name: /^Revisión/u }),
		);

		expect(checkWorker).toHaveBeenCalledTimes(2);
		expect(checkAmount).toHaveBeenCalledTimes(2);
		expect(heading()).toHaveTextContent('Gastos');
		expect(heading()).toHaveFocus();

		checkAmount.mockReturnValue(undefined);
		await userEvent.click(
			screen.getByRole('button', { name: /^Revisión/u }),
		);

		expect(heading()).toHaveTextContent('Revisión');
	});

	test('shows what a check on the way threw, at its step', async () => {
		const checkAmount = vi.fn<(data: FormData) => unknown>();

		renderWizard({
			allowStepJump: true,
			steps: [STEPS[0], { ...STEPS[1], onNext: checkAmount }, STEPS[2]],
		});

		await userEvent.click(next());
		await userEvent.click(next());
		await userEvent.click(
			screen.getByRole('button', { name: /^Datos del trabajador/u }),
		);
		checkAmount.mockRejectedValue(new Error('Monto sobre el tope'));
		await userEvent.click(
			screen.getByRole('button', { name: /^Revisión/u }),
		);

		await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
			'Monto sobre el tope',
		);
		expect(heading()).toHaveTextContent('Gastos');
	});

	test('goes back to any step before the one it starts at', async () => {
		renderWizard({ allowStepJump: true, defaultStep: 2 });

		await userEvent.click(screen.getByRole('button', { name: /^Gastos/u }));

		expect(heading()).toHaveTextContent('Gastos');
		// the step it started at stays reached
		expect(
			screen.getByRole('button', { name: /^Revisión/u }),
		).toBeInTheDocument();
	});

	test('passes its class and the native props to its form', () => {
		renderWizard({
			'aria-label': 'Solicitud de reembolso',
			className: 'extra',
		});

		expect(
			screen.getByRole('form', { name: 'Solicitud de reembolso' }),
		).toHaveClass('extra');
	});
});
