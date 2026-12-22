import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockIntersectionObserver } from '../../__mocks__/intersection-observer.mock.ts';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { SectionNav, type SectionNavItem } from './SectionNav.tsx';

inChile();

const ITEMS: SectionNavItem[] = [
	{ id: 'worker', label: 'Trabajador', state: 'complete' },
	{ id: 'accident', label: 'Accidente', state: 'error' },
	{ id: 'documents', label: 'Documentos' },
	{ id: 'review', label: 'Revisión', state: 'disabled' },
];

const Form = ({ items = ITEMS }: { items?: SectionNavItem[] }) => (
	<>
		<SectionNav items={items} label='Secciones de la denuncia' />
		{items.map((item) => (
			<section
				aria-labelledby={`${item.id}-title`}
				id={item.id}
				key={item.id}
			>
				<h2 id={`${item.id}-title`}>{item.label}</h2>
			</section>
		))}
	</>
);

const CURRENT = 'aria-current';

/** A page of 2000 px in a window of 800 (happy-dom lays nothing out). */
const tallPage = () => {
	vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(
		2000,
	);
	vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
};

/** The page scrolled to TOP, as the browser tells it. */
const scrollPage = (top: number) => {
	document.documentElement.scrollTop = top;
	globalThis.dispatchEvent(new Event('scroll'));
};

const link = (name: RegExp | string) => screen.getByRole('link', { name });
const section = (id: string) =>
	screen.getByRole('region', {
		name: String(ITEMS.find((item) => item.id === id)?.label),
	});

describe(SectionNav, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		vi.useRealTimers();
		delete document.documentElement.dataset.motion;
		document.documentElement.scrollTop = 0;
	});

	// tests
	test('is a named navigation with a link to each section and its state said', () => {
		render(<Form />);

		expect(
			screen.getByRole('navigation', {
				name: 'Secciones de la denuncia',
			}),
		).toBeInTheDocument();
		expect(link('Trabajador (Completa)')).toHaveAttribute(
			'href',
			'#worker',
		);
		expect(link('Accidente (Con errores)')).toHaveAttribute(
			'data-state',
			'error',
		);
		expect(link('Documentos')).toHaveAttribute('href', '#documents');
	});

	test('cannot go to a disabled section', () => {
		render(<Form />);

		const review = link('Revisión (No disponible)');

		expect(review).toHaveAttribute('aria-disabled', 'true');
		expect(review).not.toHaveAttribute('href');
	});

	test('marks the first section that crosses the upper part of the page', () => {
		const sight = mockIntersectionObserver();

		render(<Form />);

		expect(sight.options[0]).toMatchObject({
			rootMargin: '-1px 0px -55% 0px',
		});

		act(() => {
			sight.intersect(section('accident'), { isIntersecting: true });
			sight.intersect(section('documents'), { isIntersecting: true });
		});

		expect(link(/Accidente/u)).toHaveAttribute(CURRENT, 'location');
		expect(link('Documentos')).not.toHaveAttribute(CURRENT);

		act(() =>
			sight.intersect(section('accident'), { isIntersecting: false }),
		);

		expect(link('Documentos')).toHaveAttribute(CURRENT, 'location');
	});

	test('goes to a section: scrolls it smoothly to the top and gives it the focus', async () => {
		const scroll = vi.fn();

		vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(
			scroll,
		);
		render(<Form />);

		await userEvent.click(link('Documentos'));

		expect(scroll).toHaveBeenCalledExactlyOnceWith({
			behavior: 'smooth',
			block: 'start',
		});
		expect(section('documents')).toHaveFocus();
		expect(section('documents')).toHaveAttribute('tabindex', '-1');
		expect(link('Documentos')).toHaveAttribute(CURRENT, 'location');
		expect(globalThis.location.hash).toBe('');
	});

	test('moves at once when the person asked for less motion', async () => {
		const scroll = vi.fn();

		document.documentElement.dataset.motion = 'reduce';
		vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(
			scroll,
		);
		render(<Form />);

		await userEvent.click(link(/Accidente/u));

		expect(scroll).toHaveBeenCalledWith(
			expect.objectContaining({ behavior: 'instant' }),
		);
	});

	test('starts to read under what sticks over the sections, and follows its size', () => {
		const sight = mockIntersectionObserver();
		const sizes = mockResizeObserver();

		render(<Form />);
		section('worker').style.scrollMarginTop = '61px';
		act(() => sizes.resize());
		act(() => sizes.resize());

		expect(sight.options.map((option) => option?.rootMargin)).toStrictEqual(
			['-1px 0px -55% 0px', '-62px 0px -55% 0px'],
		);
		expect(sight.count).toBe(1);
	});

	test('keeps the section gone to until the person scrolls away from it', async () => {
		tallPage();
		vi.useFakeTimers({ shouldAdvanceTime: true });

		const sight = mockIntersectionObserver();

		render(<Form />);
		await userEvent.click(link('Documentos'));

		// a long scroll passes over another section on its way
		act(() => {
			scrollPage(400);
			sight.intersect(section('accident'), { isIntersecting: true });
			vi.advanceTimersByTime(100);
			scrollPage(900);
			vi.advanceTimersByTime(100);
			scrollPage(1150);
		});

		expect(link('Documentos')).toHaveAttribute(CURRENT, 'location');

		// it arrived; a nudge does not leave it
		act(() => {
			vi.advanceTimersByTime(200);
			scrollPage(1140);
		});

		expect(link('Documentos')).toHaveAttribute(CURRENT, 'location');

		act(() => scrollPage(1100));

		expect(link(/Accidente/u)).toHaveAttribute(CURRENT, 'location');
	});

	test('lets the person take over a scroll on its way', async () => {
		tallPage();

		const sight = mockIntersectionObserver();

		render(<Form />);
		await userEvent.click(link('Documentos'));
		act(() => {
			sight.intersect(section('worker'), { isIntersecting: true });
			scrollPage(100);
			globalThis.dispatchEvent(new Event('wheel'));
			scrollPage(20);
		});

		expect(link(/Trabajador/u)).toHaveAttribute(CURRENT, 'location');
	});

	test('follows a section drawn again with the same id', () => {
		const sight = mockIntersectionObserver();
		const { rerender } = render(
			<>
				<SectionNav items={[{ id: 'files', label: 'Archivos' }]} />
				<section aria-label='Archivos' id='files' />
			</>,
		);

		rerender(
			<>
				<SectionNav items={[{ id: 'files', label: 'Archivos' }]} />
				<fieldset aria-label='Archivos' id='files' />
			</>,
		);
		act(() => {
			scrollPage(10);
			sight.intersect(screen.getByRole('group', { name: 'Archivos' }), {
				isIntersecting: true,
			});
		});

		expect(link('Archivos')).toHaveAttribute(CURRENT, 'location');
	});

	test('marks the last section at the end of the scroll, however short', () => {
		const sight = mockIntersectionObserver();

		tallPage();
		render(<Form />);
		act(() => {
			sight.intersect(section('documents'), { isIntersecting: true });
			scrollPage(1200);
		});

		expect(link(/Revisión/u)).not.toHaveAttribute(CURRENT);
		expect(link('Documentos')).toHaveAttribute(CURRENT, 'location');
	});

	test('keeps the marked section when the states change', async () => {
		mockIntersectionObserver();

		const { rerender } = render(<Form />);

		await userEvent.click(link('Documentos'));
		rerender(
			<Form
				items={ITEMS.map((item) => ({ ...item, state: 'complete' }))}
			/>,
		);

		expect(link('Documentos (Completa)')).toHaveAttribute(
			CURRENT,
			'location',
		);
	});

	test('counts what is missing, or says it under the label', () => {
		const items: SectionNavItem[] = [
			{
				id: 'worker',
				label: 'Trabajador',
				missing: 1,
				state: 'incomplete',
			},
			{ id: 'accident', label: 'Accidente', missing: 3, state: 'error' },
			{ id: 'documents', label: 'Documentos', state: 'optional' },
			{ id: 'review', label: 'Revisión', state: 'incomplete' },
		];
		const { rerender } = render(<SectionNav items={items} />);

		expect(link('Trabajador (Falta 1 dato)')).toHaveTextContent('1');
		expect(link('Accidente (Faltan 3 datos)')).toHaveTextContent('3');
		expect(link('Revisión (Incompleta)')).toBeInTheDocument();

		rerender(<SectionNav hints items={items} />);

		expect(screen.getByText('Faltan 3 datos')).toBeVisible();
		expect(screen.getByText('Opcional')).toBeVisible();
	});

	test('sums up the sections that ask for something', () => {
		const { rerender } = render(<SectionNav items={ITEMS} summary />);

		expect(screen.getByText('1 de 4 completas')).toBeInTheDocument();

		rerender(
			<SectionNav
				items={[{ id: 'a', label: 'Notas', state: 'optional' }]}
				summary
			/>,
		);

		expect(screen.queryByText(/completa/u)).not.toBeInTheDocument();
	});

	test('moves the bar of its summary to its share, without laying anything out', () => {
		render(<SectionNav items={ITEMS} summary />);

		expect(document.body.innerHTML).toContain(
			'--ui-section-nav-share: 25%',
		);
		expect(document.body.innerHTML).not.toContain('inline-size');
	});

	test('is a row over the form, without the place of each section', () => {
		render(<SectionNav items={ITEMS} placement='top' />);

		expect(link('Documentos')).toHaveTextContent(/^Documentos$/u);
		expect(link('Trabajador (Completa)')).toBeInTheDocument();
		expect(link('Accidente (Con errores)')).toBeInTheDocument();
	});

	test('follows a link whose section is not on the page', async () => {
		render(<SectionNav items={[{ id: 'missing', label: 'Anexos' }]} />);

		await userEvent.click(link('Anexos'));

		expect(link('Anexos')).not.toHaveAttribute(CURRENT);
	});

	test('marks only a section gone to without IntersectionObserver', async () => {
		vi.stubGlobal('IntersectionObserver', undefined);
		render(<Form />);

		expect(
			screen.queryByRole('link', { current: 'location' }),
		).not.toBeInTheDocument();

		await userEvent.click(link('Documentos'));

		expect(link('Documentos')).toHaveAttribute(CURRENT, 'location');
	});

	test('keeps the current chip in sight when the list scrolls sideways', () => {
		const sight = mockIntersectionObserver();
		const scrollTo = vi.fn();

		vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(
			600,
		);
		vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
			300,
		);
		vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(
			400,
		);
		vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(
			100,
		);
		vi.spyOn(HTMLElement.prototype, 'scrollTo').mockImplementation(
			scrollTo,
		);
		render(<Form />);

		act(() =>
			sight.intersect(section('documents'), { isIntersecting: true }),
		);

		expect(scrollTo).toHaveBeenCalledWith({ left: 300 });
	});
});
