import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockRect } from '../../__mocks__/rect.mock.ts';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { formatRut } from '../../format/rut.ts';
import { Badge } from '../badge/Badge.tsx';
import { PatientBanner, type PatientFlag } from './PatientBanner.tsx';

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

const FLAGS: readonly PatientFlag[] = [
	{ kind: 'fall', label: 'Riesgo de caída', severity: 'moderate' },
	{
		detail: 'Precauciones de contacto desde el 2 de diciembre.',
		kind: 'isolation',
		label: 'Aislamiento de contacto',
		severity: 'moderate',
	},
	{
		detail: 'Anafilaxia en 2019.',
		kind: 'allergy',
		label: 'Alergia a penicilina',
		severity: 'high',
	},
	{ kind: 'other', label: 'Donante de órganos' },
];
const ALLERGY = 'Alergia a penicilina (Gravedad alta)';
const DETAIL = 'Anafilaxia en 2019.';

const flagList = () => screen.getByRole('list', { name: 'Alertas clínicas' });
/** The flags in sight, as assistive technology names them. */
const shownFlags = () =>
	within(flagList())
		.getAllByRole('listitem')
		.filter((item) => !('overflow' in item.dataset))
		.map((item) => item.textContent);

/** Lays the flags out in one line of `room` px, each 100 px wide, and tells the list its size. */
const layFlagsOut = (room: number) => {
	const list = flagList();

	mockRect(list, { height: 24, left: 0, top: 0, width: room });

	for (const item of within(list).getAllByRole('listitem'))
		mockRect(item, {
			height: 24,
			left: 0,
			top: 0,
			width: 'more' in item.dataset ? 40 : 100,
		});
};

describe('PatientBanner flags', () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	// tests
	test('lists no flags when it has none', () => {
		render(<PatientBanner {...PATIENT} flags={[]} />);

		expect(screen.queryByRole('list')).not.toBeInTheDocument();
		expect(banner()).not.toHaveAttribute('data-deceased');
	});

	test('lists the flags by severity, then by kind, each with its severity in words', () => {
		render(<PatientBanner {...PATIENT} flags={FLAGS} />);

		expect(shownFlags()).toStrictEqual([
			ALLERGY,
			'Aislamiento de contacto (Gravedad moderada)',
			'Riesgo de caída (Gravedad moderada)',
			'Donante de órganos',
		]);
		// what decides the icon and the tone of each one
		expect(
			within(flagList())
				.getAllByRole('listitem')
				.map(({ dataset }) => [dataset.kind, dataset.severity]),
		).toStrictEqual([
			['allergy', 'high'],
			['isolation', 'moderate'],
			['fall', 'moderate'],
			['other', undefined],
		]);
	});

	test('shows a deceased first, and marks the whole banner', () => {
		render(
			<PatientBanner
				{...PATIENT}
				flags={[
					...FLAGS,
					{ kind: 'deceased', label: 'Fallecido el 3 de diciembre' },
				]}
			/>,
		);

		expect(shownFlags()[0]).toBe('Fallecido el 3 de diciembre');
		expect(banner()).toHaveAttribute('data-deceased');
	});

	test('draws a flag without a detail as text, and one with a detail as a button', () => {
		render(<PatientBanner {...PATIENT} flags={FLAGS} />);

		expect(
			within(flagList())
				.getAllByRole('button')
				.map((button) => button.textContent),
		).toStrictEqual([
			ALLERGY,
			'Aislamiento de contacto (Gravedad moderada)',
		]);
		expect(screen.queryByText(DETAIL)).not.toBeInTheDocument();
	});

	test('shows the detail of a flag when the keyboard reaches it, and Escape puts it away', async () => {
		render(<PatientBanner {...PATIENT} flags={FLAGS} />);

		const flag = screen.getByRole('button', { name: ALLERGY });

		act(() => flag.focus());

		expect(screen.getByText(DETAIL)).toBeVisible();
		// the card says the severity in words too, for who sees it
		expect(screen.getByText('Gravedad alta')).toBeVisible();
		expect(flag).toHaveAttribute('aria-details');

		await userEvent.keyboard('{Escape}');

		expect(screen.queryByText(DETAIL)).not.toBeInTheDocument();
	});

	test('shows the detail of a flag when the pointer rests on it', async () => {
		render(<PatientBanner {...PATIENT} flags={FLAGS} />);

		await userEvent.hover(screen.getByRole('button', { name: ALLERGY }));

		await expect(screen.findByText(DETAIL)).resolves.toBeVisible();
	});

	test('shows the detail of a flag on a tap, and puts it away on the next one', () => {
		render(<PatientBanner {...PATIENT} flags={FLAGS} />);

		const flag = screen.getByRole('button', { name: ALLERGY });
		const tap = () => {
			fireEvent.pointerDown(flag, { pointerType: 'touch' });
			fireEvent.click(flag);
		};

		tap();

		expect(screen.getByText(DETAIL)).toBeVisible();

		tap();

		expect(screen.queryByText(DETAIL)).not.toBeInTheDocument();
	});

	test('keeps every flag in sight while it is whole, whatever the room', () => {
		const room = mockResizeObserver();

		render(<PatientBanner {...PATIENT} compact={false} flags={FLAGS} />);
		layFlagsOut(120);
		act(() => room.resize());

		expect(shownFlags()).toHaveLength(4);
		expect(
			screen.queryByRole('button', { name: /alertas? más/u }),
		).not.toBeInTheDocument();
	});

	test('folded, counts the flags that do not fit and opens them from the count', async () => {
		const room = mockResizeObserver();

		render(<PatientBanner {...PATIENT} compact flags={FLAGS} />);

		// before it is measured, all of them
		expect(shownFlags()).toHaveLength(4);

		layFlagsOut(260);
		act(() => room.resize());

		const more = screen.getByRole('button', {
			name: '+2 alertas más: Riesgo de caída y Donante de órganos',
		});

		expect(shownFlags()).toStrictEqual([
			ALLERGY,
			'Aislamiento de contacto (Gravedad moderada)',
			more.textContent,
		]);
		expect(more).toHaveAttribute('aria-expanded', 'false');

		await userEvent.click(more);

		const rest = within(
			screen.getByRole('dialog', { name: '+2 alertas más' }),
		);

		expect(
			rest.getAllByRole('listitem').map((item) => item.textContent),
		).toStrictEqual([
			'Riesgo de caídaGravedad moderada',
			'Donante de órganos',
		]);
	});

	test('folded, writes out the detail of a flag behind the count', async () => {
		const room = mockResizeObserver();

		render(<PatientBanner {...PATIENT} compact flags={FLAGS} />);
		layFlagsOut(150);
		act(() => room.resize());

		await userEvent.click(
			screen.getByRole('button', { name: /^\+3 alertas más/u }),
		);

		expect(
			within(screen.getByRole('dialog')).getByText(
				'Precauciones de contacto desde el 2 de diciembre.',
			),
		).toBeVisible();
	});

	test('folded, shows every flag again once there is room, and keeps the first with no room at all', () => {
		const room = mockResizeObserver();

		render(<PatientBanner {...PATIENT} compact flags={FLAGS} />);
		layFlagsOut(0);
		act(() => room.resize());

		expect(shownFlags()).toHaveLength(2);
		expect(shownFlags()[0]).toBe(ALLERGY);
		expect(
			screen.getByRole('button', { name: /^\+3 alertas más/u }),
		).toBeInTheDocument();

		layFlagsOut(500);
		act(() => room.resize());

		expect(shownFlags()).toHaveLength(4);
		expect(
			screen.queryByRole('button', { name: /alertas más/u }),
		).not.toBeInTheDocument();
	});

	test('folded, says «alerta» for one flag behind the count', () => {
		const room = mockResizeObserver();

		render(<PatientBanner {...PATIENT} compact flags={FLAGS} />);
		layFlagsOut(380);
		act(() => room.resize());

		expect(
			screen.getByRole('button', {
				name: '+1 alerta más: Donante de órganos',
			}),
		).toBeInTheDocument();
	});

	test('keeps every flag where there is no ResizeObserver', () => {
		vi.stubGlobal('ResizeObserver', undefined);

		render(<PatientBanner {...PATIENT} compact flags={FLAGS} />);

		expect(shownFlags()).toHaveLength(4);
	});

	test('takes the texts of the flags given, next to the free alerts', () => {
		render(
			<PatientBanner
				{...PATIENT}
				alerts={<Badge>Paciente VIP</Badge>}
				flags={FLAGS}
				labels={{
					flags: 'Alertas del paciente',
					severityHigh: 'Grave',
				}}
			/>,
		);

		expect(
			within(
				screen.getByRole('list', { name: 'Alertas del paciente' }),
			).getAllByRole('listitem')[0],
		).toHaveTextContent('Alergia a penicilina (Grave)');
		expect(
			within(screen.getByRole('group', { name: 'Alertas' })).getByText(
				'Paciente VIP',
			),
		).toBeInTheDocument();
	});
});
