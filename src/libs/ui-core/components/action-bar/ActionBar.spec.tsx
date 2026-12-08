import { readFileSync } from 'node:fs';
import { act, cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockIntersectionObserver } from '../../__mocks__/intersection-observer.mock.ts';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Button } from '../button/Button.tsx';
import { ActionBar } from './ActionBar.tsx';

inChile();

const STUCK_ATTR = 'data-stuck';

/** A stylesheet as text (a spec gets a CSS Module as its classes, even with `?raw`). */
const stylesheet = (path: string) =>
	readFileSync(new URL(path, import.meta.url), 'utf8');

const bar = () => screen.getByRole('group', { name: 'Acciones' });

/** Where the bar is against the bottom of what scrolls it (at 600 px). */
const AT_REST = { boundingClientRect: { bottom: 560 }, intersectionRatio: 1 };
const STUCK = { boundingClientRect: { bottom: 602 }, intersectionRatio: 0.98 };
const SCROLLED_AWAY = {
	boundingClientRect: { bottom: 10 },
	intersectionRatio: 0.2,
};

const at = (where: {
	boundingClientRect: { bottom: number };
	intersectionRatio: number;
}) =>
	({
		...where,
		boundingClientRect: where.boundingClientRect as DOMRectReadOnly,
		rootBounds: { bottom: 600 } as DOMRectReadOnly,
	}) as const;

describe(ActionBar, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	// tests
	test('puts the main actions, the secondary ones and the status in one named group', () => {
		render(
			<ActionBar
				secondary={<Button variant='ghost'>Cancelar</Button>}
				status='Cambios sin guardar'
			>
				<Button>Enviar denuncia</Button>
			</ActionBar>,
		);

		expect(bar()).toContainElement(
			screen.getByRole('button', { name: 'Cancelar' }),
		);
		expect(bar()).toContainElement(
			screen.getByRole('button', { name: 'Enviar denuncia' }),
		);
		expect(screen.getByRole('status')).toHaveTextContent(
			'Cambios sin guardar',
		);
	});

	test('keeps its status region while it says nothing, so a change is heard', () => {
		render(
			<ActionBar>
				<Button>Guardar</Button>
			</ActionBar>,
		);

		expect(screen.getByRole('status')).toBeEmptyDOMElement();
	});

	test('watches itself in what scrolls it, whole or not', () => {
		const sight = mockIntersectionObserver();

		render(
			<div
				data-testid='scroller'
				style={{ overflowY: 'auto', paddingBlockEnd: '16px' }}
			>
				<ActionBar>
					<Button>Guardar</Button>
				</ActionBar>
			</div>,
		);

		expect(bar()).toHaveAttribute('data-sticky');
		expect(bar()).not.toHaveAttribute(STUCK_ATTR);
		expect(sight.options[0]).toMatchObject({
			rootMargin: '0px 0px -15px 0px',
			threshold: [1],
		});
		expect(sight.options[0]?.root).toBe(screen.getByTestId('scroller'));
	});

	test('casts its shadow only while content scrolls under it', () => {
		const sight = mockIntersectionObserver();

		render(
			<ActionBar>
				<Button>Guardar</Button>
			</ActionBar>,
		);

		act(() => sight.intersect(bar(), at(STUCK)));

		expect(bar()).toHaveAttribute(STUCK_ATTR);

		act(() => sight.intersect(bar(), at(AT_REST)));

		expect(bar()).not.toHaveAttribute(STUCK_ATTR);

		act(() => sight.intersect(bar(), at(SCROLLED_AWAY)));

		expect(bar()).not.toHaveAttribute(STUCK_ATTR);
	});

	test('watches nothing when it does not stick', () => {
		const sight = mockIntersectionObserver();

		render(
			<ActionBar sticky={false}>
				<Button>Guardar</Button>
			</ActionBar>,
		);

		expect(bar()).not.toHaveAttribute('data-sticky');
		expect(sight.count).toBe(0);
	});

	test('lies flat without IntersectionObserver', () => {
		vi.stubGlobal('IntersectionObserver', undefined);

		render(
			<ActionBar>
				<Button>Guardar</Button>
			</ActionBar>,
		);

		expect(bar()).not.toHaveAttribute(STUCK_ATTR);
	});

	test('casts the upward shadow of the token scale, declared in the light and the dark theme', () => {
		const token = '--ui-shadow-side-bottom';
		const css = stylesheet('ActionBar.module.css');

		expect(css).toContain(`box-shadow: var(${token})`);
		// no shadow of its own, built by hand from the shadow colour
		expect(css).not.toContain('--ui-color-shadow');
		expect(stylesheet('../../styles/tokens/primary.css')).toContain(
			`${token}:`,
		);
		expect(stylesheet('../../styles/themes/dark.css')).toContain(
			`${token}:`,
		);
	});

	test('passes its class, its ref, its label and the native props', () => {
		const ref = createRef<HTMLDivElement>();

		render(
			<ActionBar
				className='extra'
				data-testid='bar'
				label='Acciones de la denuncia'
				ref={ref}
			/>,
		);

		const group = screen.getByRole('group', {
			name: 'Acciones de la denuncia',
		});

		expect(group).toHaveClass('extra');
		expect(group).toHaveAttribute('data-testid', 'bar');
		expect(ref.current).toBe(group);
	});
});
