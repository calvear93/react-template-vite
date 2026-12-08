import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { formatRut } from '../../format/rut.ts';
import { Badge } from '../badge/Badge.tsx';
import { PatientBanner } from './PatientBanner.tsx';

inChile();

/** A patient of a Chilean app: its document is the RUT, shown formatted. */
const PATIENT = {
	birthDate: '1988-05-14',
	documentNumber: '12345678-5',
	episode: 'EP-0004512',
	formatDocument: formatRut,
	insurance: 'FONASA B',
	labels: { copyDocument: 'Copiar RUT', document: 'RUT' },
	name: 'María José Contreras Fuentes',
	sex: 'Femenino',
	today: '2026-12-07',
};

/** An IntersectionObserver the test drives: it reports what the test says. */
const mockIntersection = () => {
	const observers: { callback: IntersectionObserverCallback }[] = [];

	vi.stubGlobal(
		'IntersectionObserver',
		class {
			constructor(callback: IntersectionObserverCallback) {
				observers.push({ callback });
			}
			disconnect = vi.fn();

			observe = vi.fn();
		},
	);

	return {
		/** Says the banner is stuck at the top (its top clipped) or not. */
		stick: (isStuck: boolean) =>
			act(() => {
				for (const { callback } of observers)
					callback(
						[
							{
								boundingClientRect: { top: isStuck ? 99 : 100 },
								intersectionRatio: isStuck ? 0.98 : 1,
								intersectionRect: { top: 100 },
							} as IntersectionObserverEntry,
						],
						{} as IntersectionObserver,
					);
			}),
	};
};

const COPY = 'Copiar RUT';
const BABY = 'Tomás Rojas';

const banner = () => screen.getByRole('region', { name: 'Paciente' });
const isCompact = () => banner().dataset.compact;

describe(PatientBanner, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	// tests
	test.each([
		PATIENT.name,
		'12.345.678-5',
		'38 años',
		'Femenino',
		'FONASA B',
		'EP-0004512',
		// each value goes with its name
		'Previsión',
		'Episodio',
	])('is a region that shows «%s»', (text) => {
		render(<PatientBanner {...PATIENT} />);

		expect(within(banner()).getByText(text)).toBeInTheDocument();
	});

	test('says the age of a baby in months', () => {
		render(
			<PatientBanner
				birthDate='2026-04-20'
				name={BABY}
				today='2026-12-07'
			/>,
		);

		expect(screen.getByText('7 meses')).toBeInTheDocument();
	});

	test('says one year and one month in the singular', () => {
		render(
			<PatientBanner
				birthDate='2025-11-01'
				name={BABY}
				today='2026-12-07'
			/>,
		);

		expect(screen.getByText('1 año')).toBeInTheDocument();

		cleanup();
		render(
			<PatientBanner
				birthDate='2026-11-01'
				name={BABY}
				today='2026-12-07'
			/>,
		);

		expect(screen.getByText('1 mes')).toBeInTheDocument();
	});

	test('leaves out what it was not given', () => {
		render(<PatientBanner name='Paciente sin datos' />);

		expect(screen.queryByText('Documento')).not.toBeInTheDocument();
		expect(screen.queryByText('Edad')).not.toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: COPY }),
		).not.toBeInTheDocument();
		expect(screen.queryByRole('group')).not.toBeInTheDocument();
	});

	test('copies the RUT as it travels', async () => {
		const writeText = vi.fn<(text: string) => Promise<void>>();

		writeText.mockResolvedValue();
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: { writeText },
		});
		onTestFinished(() => {
			Reflect.deleteProperty(navigator, 'clipboard');
		});
		render(<PatientBanner {...PATIENT} />);

		fireEvent.click(screen.getByRole('button', { name: COPY }));
		await act(() => Promise.resolve());

		expect(writeText).toHaveBeenCalledWith('12345678-5');
	});

	test('groups its alerts and holds its actions', () => {
		render(
			<PatientBanner
				{...PATIENT}
				actions={<button type='button'>Ver ficha</button>}
				alerts={
					<>
						<Badge tone='danger'>Alergias</Badge>
						<Badge tone='warning'>Riesgo de caída</Badge>
					</>
				}
			/>,
		);

		const alerts = screen.getByRole('group', { name: 'Alertas' });

		expect(within(alerts).getByText('Alergias')).toBeInTheDocument();
		expect(within(alerts).getByText('Riesgo de caída')).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Ver ficha' }),
		).toBeInTheDocument();
	});

	test('adds the details given, in order', () => {
		render(
			<PatientBanner
				{...PATIENT}
				details={[
					{ label: 'Cama', value: '304-B' },
					{ label: 'Centro', value: 'Hospital del Trabajador' },
				]}
			/>,
		);

		expect(screen.getByText('Cama')).toBeInTheDocument();
		expect(screen.getByText('304-B')).toBeInTheDocument();
		expect(screen.getByText('Hospital del Trabajador')).toBeInTheDocument();
	});

	test('folds to one line once it is stuck at the top, and unfolds back', () => {
		const sight = mockIntersection();

		render(<PatientBanner {...PATIENT} />);

		expect(banner()).toHaveAttribute('data-sticky', '');
		expect(isCompact()).toBe('false');

		sight.stick(true);

		expect(isCompact()).toBe('true');
		// folded, the RUT can still be copied
		expect(screen.getByRole('button', { name: COPY })).toBeInTheDocument();

		sight.stick(false);

		expect(isCompact()).toBe('false');
	});

	test('keeps the room it took whole while folded, so the page under it does not move', () => {
		const sight = mockIntersection();
		const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get');

		render(<PatientBanner {...PATIENT} />);
		// whole when it sticks, then folded
		height.mockReturnValueOnce(150).mockReturnValue(50);
		sight.stick(true);

		expect(banner()).toHaveStyle({ marginBlockEnd: '100px' });

		sight.stick(false);

		expect(banner()).toHaveStyle({ marginBlockEnd: '' });
	});

	test('does not fold when it is not sticky, nor where nothing observes', () => {
		const sight = mockIntersection();

		render(<PatientBanner {...PATIENT} sticky={false} />);
		sight.stick(true);

		expect(banner()).not.toHaveAttribute('data-sticky');
		expect(isCompact()).toBe('false');

		cleanup();
		vi.stubGlobal('IntersectionObserver', undefined);
		render(<PatientBanner {...PATIENT} />);

		expect(isCompact()).toBe('false');
	});

	test('is compact when told, whatever the scroll', () => {
		const sight = mockIntersection();

		render(<PatientBanner {...PATIENT} compact />);
		sight.stick(false);

		expect(isCompact()).toBe('true');
	});

	test('takes the texts given and passes its class and ref', () => {
		const ref = createRef<HTMLElement>();

		render(
			<PatientBanner
				{...PATIENT}
				className='extra'
				labels={{
					...PATIENT.labels,
					insurance: 'Convenio',
					region: undefined,
				}}
				ref={ref}
			/>,
		);

		expect(screen.getByText('Convenio')).toBeInTheDocument();
		expect(banner()).toHaveClass('extra');
		expect(ref.current).toBe(banner());
	});
});
