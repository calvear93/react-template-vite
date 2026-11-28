import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { RingProgress } from './RingProgress.tsx';

inChile();

const ring = (name = 'Denuncias cerradas') =>
	screen.getByRole('progressbar', { name });

/** A share as the kit writes it (a narrow space before the sign). */
const percent = (share: number) =>
	new Intl.NumberFormat('es-CL', { style: 'percent' }).format(share);

const now = (element: HTMLElement) =>
	Number(element.getAttribute('aria-valuenow'));

describe(RingProgress, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a progress bar named by its label, its share said as a percentage', () => {
		render(<RingProgress label='Denuncias cerradas' value={72} />);

		expect(now(ring())).toBe(72);
		expect(ring()).toHaveAttribute('aria-valuemin', '0');
		expect(ring()).toHaveAttribute('aria-valuemax', '100');
		expect(ring()).toHaveAttribute('aria-valuetext', percent(0.72));
		expect(ring()).toHaveTextContent(percent(0.72));
	});

	test('measures against its own max', () => {
		render(<RingProgress label='Documentos' max={8} value={6} />);

		expect(now(ring('Documentos'))).toBe(6);
		expect(ring('Documentos')).toHaveAttribute('aria-valuemax', '8');
		expect(ring('Documentos')).toHaveAttribute(
			'aria-valuetext',
			percent(0.75),
		);
	});

	test.each([
		{ expected: 0, text: percent(0), value: -10 },
		{ expected: 100, text: percent(1), value: 140 },
		{ expected: 0, text: percent(0), value: Number.NaN },
	])('keeps $value within its range', ({ expected, text, value }) => {
		render(<RingProgress label='Avance' value={value} />);

		expect(now(ring('Avance'))).toBe(expected);
		expect(ring('Avance')).toHaveTextContent(text);
	});

	test('takes nothing as a share of a whole of none', () => {
		render(<RingProgress label='Avance' max={0} value={3} />);

		expect(ring('Avance')).toHaveAttribute('aria-valuetext', percent(0));
	});

	test('shows what it is given in its center, the percentage still said', () => {
		render(
			<RingProgress label='Documentos' max={8} value={6}>
				6 de 8
			</RingProgress>,
		);

		expect(ring('Documentos')).toHaveTextContent('6 de 8');
		expect(ring('Documentos')).toHaveAttribute(
			'aria-valuetext',
			percent(0.75),
		);
	});

	test.each(['sm', 'md', 'lg'] as const)(
		'draws its ring at the %s size, the tone and thickness given',
		(size) => {
			render(
				<RingProgress
					label='Avance'
					size={size}
					thickness={4}
					tone='danger'
					value={50}
				/>,
			);

			expect(ring('Avance')).toHaveAttribute('data-size', size);
			expect(ring('Avance')).toHaveAttribute('data-tone', 'danger');
		},
	);

	test('keeps the class and the ref given', () => {
		const ref = createRef<HTMLDivElement>();

		render(
			<RingProgress
				className='extra'
				label='Avance'
				ref={ref}
				value={1}
			/>,
		);

		expect(ring('Avance')).toHaveClass('extra');
		expect(ref.current).toBe(ring('Avance'));
	});
});
