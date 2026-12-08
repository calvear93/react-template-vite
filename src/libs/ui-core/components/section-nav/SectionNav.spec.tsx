import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockIntersectionObserver } from '../../__mocks__/intersection-observer.mock.ts';
import { inChile } from '../../__mocks__/locale.mock.ts';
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
			rootMargin: '0px 0px -55% 0px',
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

	test('keeps the section gone to while the scroll that takes it there runs', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });

		const sight = mockIntersectionObserver();

		render(<Form />);
		await userEvent.click(link('Documentos'));

		// the scroll passes over another section on its way
		act(() =>
			sight.intersect(section('accident'), { isIntersecting: true }),
		);

		expect(link('Documentos')).toHaveAttribute(CURRENT, 'location');

		// the scroll ended: what crosses the top is marked again
		act(() => {
			globalThis.dispatchEvent(new Event('scrollend'));
			sight.intersect(section('worker'), { isIntersecting: true });
		});

		expect(link(/Trabajador/u)).toHaveAttribute(CURRENT, 'location');
	});

	test('releases the section gone to after a while if the scroll never says it ended', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });

		const sight = mockIntersectionObserver();

		render(<Form />);
		await userEvent.click(link('Documentos'));
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		act(() => sight.intersect(section('worker'), { isIntersecting: true }));

		expect(link(/Trabajador/u)).toHaveAttribute(CURRENT, 'location');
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
