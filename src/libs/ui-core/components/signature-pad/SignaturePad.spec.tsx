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
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { Field } from '../field/Field.tsx';
import { SignaturePad } from './SignaturePad.tsx';

inChile();

const IMAGE = 'data:image/png;base64,RklSTUE=';
const UNDO = 'Deshacer';
const CLEAR = 'Limpiar';

/** A 2D context that records what is drawn (happy-dom draws nothing). */
const mockCanvas = () => {
	const pen = {
		arc: vi.fn(),
		beginPath: vi.fn(),
		clearRect: vi.fn(),
		fill: vi.fn(),
		fillText: vi.fn(),
		lineTo: vi.fn(),
		measureText: vi.fn(() => ({ width: 120 })),
		moveTo: vi.fn(),
		quadraticCurveTo: vi.fn(),
		setTransform: vi.fn(),
		stroke: vi.fn(),
	};

	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
		pen as unknown as CanvasRenderingContext2D,
	);
	vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(IMAGE);

	return pen;
};

const canvas = () => screen.getByRole('img');

/** A stroke of the pen across the pad, through the points given. */
const draw = (
	points: [number, number][],
	{
		end = 'pointerUp',
		...init
	}: PointerEventInit & { end?: 'pointerCancel' | 'pointerUp' } = {},
) => {
	const [[x, y], ...rest] = points;

	fireEvent.pointerDown(canvas(), {
		pointerId: 1,
		clientX: x,
		clientY: y,
		pointerType: 'pen',
		...init,
	});

	for (const [moveX, moveY] of rest)
		fireEvent.pointerMove(canvas(), {
			pointerId: 1,
			clientX: moveX,
			clientY: moveY,
		});

	fireEvent[end](canvas(), { pointerId: 1 });
};

describe(SignaturePad, () => {
	// hooks
	beforeEach(() => {
		mockResizeObserver();
	});

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('is a group named «Firma», its image empty and nothing to undo', () => {
		mockCanvas();
		render(<SignaturePad />);

		const pad = screen.getByRole('group', { name: 'Firma' });

		expect(
			within(pad).getByRole('img', { name: 'Sin firma' }),
		).toHaveAccessibleDescription(
			'Firme con el mouse, el lápiz o el dedo dentro del recuadro.',
		);
		expect(screen.getByRole('button', { name: UNDO })).toBeDisabled();
		expect(screen.getByRole('button', { name: CLEAR })).toBeDisabled();
	});

	test('draws a stroke as a smooth line and sends its image', () => {
		const pen = mockCanvas();
		const onChange = vi.fn();

		render(<SignaturePad onChange={onChange} />);
		draw([
			[10, 10],
			[20, 15],
			[30, 25],
			[40, 20],
		]);

		expect(onChange).toHaveBeenLastCalledWith(IMAGE);
		expect(canvas()).toHaveAccessibleName('Firmada');
		expect(pen.quadraticCurveTo).toHaveBeenCalled();
		expect(screen.getByRole('button', { name: UNDO })).toBeEnabled();
	});

	test('takes the last stroke back, and says when none is left', () => {
		mockCanvas();
		const onChange = vi.fn();

		render(<SignaturePad onChange={onChange} />);
		draw([
			[10, 10],
			[20, 20],
		]);
		draw([[50, 50]]);
		fireEvent.click(screen.getByRole('button', { name: UNDO }));

		expect(onChange).toHaveBeenLastCalledWith(IMAGE);

		fireEvent.click(screen.getByRole('button', { name: UNDO }));

		expect(onChange).toHaveBeenLastCalledWith(null);
		expect(canvas()).toHaveAccessibleName('Sin firma');
	});

	test('clears every stroke', () => {
		mockCanvas();
		const onChange = vi.fn();

		render(<SignaturePad onChange={onChange} />);
		draw([
			[10, 10],
			[20, 20],
		]);
		draw([
			[30, 30],
			[40, 40],
		]);
		fireEvent.click(screen.getByRole('button', { name: CLEAR }));

		expect(onChange).toHaveBeenLastCalledWith(null);
		expect(screen.getByRole('button', { name: UNDO })).toBeDisabled();
	});

	test('ends a stroke the browser cancels too', () => {
		mockCanvas();
		const onChange = vi.fn();

		render(<SignaturePad onChange={onChange} />);
		draw(
			[
				[10, 10],
				[20, 20],
			],
			{ end: 'pointerCancel' },
		);

		expect(onChange).toHaveBeenCalledWith(IMAGE);
	});

	test('keeps every point the browser merged into one move', () => {
		const pen = mockCanvas();

		render(<SignaturePad />);
		fireEvent.pointerDown(canvas(), {
			pointerId: 1,
			clientX: 0,
			clientY: 0,
		});

		const move = new PointerEvent('pointermove', { bubbles: true });

		Object.defineProperty(move, 'getCoalescedEvents', {
			value: () => [
				{ clientX: 5, clientY: 5 },
				{ clientX: 10, clientY: 0 },
				{ clientX: 15, clientY: 5 },
			],
		});
		fireEvent(canvas(), move);
		fireEvent.pointerUp(canvas(), { pointerId: 1 });

		// four points: two curves through their middles, then the last one
		expect(pen.quadraticCurveTo).toHaveBeenLastCalledWith(10, 0, 12.5, 2.5);
	});

	test('draws nothing with another button of the mouse, nor disabled', () => {
		mockCanvas();
		const onChange = vi.fn();

		render(<SignaturePad onChange={onChange} />);
		draw(
			[
				[10, 10],
				[20, 20],
			],
			{ button: 2, pointerType: 'mouse' },
		);
		// a move without a press draws nothing either
		fireEvent.pointerMove(canvas(), { clientX: 5, clientY: 5 });

		expect(onChange).not.toHaveBeenCalled();

		cleanup();
		render(<SignaturePad disabled onChange={onChange} />);
		draw([
			[10, 10],
			[20, 20],
		]);

		expect(onChange).not.toHaveBeenCalled();
	});

	test('signs with the keyboard: the name typed is drawn as the signature', async () => {
		const pen = mockCanvas();
		const onChange = vi.fn();

		render(<SignaturePad onChange={onChange} />);
		await userEvent.click(screen.getByRole('radio', { name: 'Escribir' }));
		await userEvent.type(
			screen.getByRole('textbox', {
				name: 'Escriba su nombre como firma',
			}),
			'Ana Pérez',
		);

		expect(pen.fillText).toHaveBeenLastCalledWith(
			'Ana Pérez',
			expect.any(Number),
			expect.any(Number),
		);
		expect(onChange).toHaveBeenLastCalledWith(IMAGE);
		expect(
			screen.queryByRole('button', { name: UNDO }),
		).not.toBeInTheDocument();

		await userEvent.click(screen.getByRole('button', { name: CLEAR }));

		expect(screen.getByRole('textbox')).toHaveValue('');
		expect(onChange).toHaveBeenLastCalledWith(null);
	});

	test('fits a long typed name in the pad', async () => {
		const pen = mockCanvas();

		pen.measureText.mockReturnValue({ width: 5000 });
		render(<SignaturePad />);
		await userEvent.click(screen.getByRole('radio', { name: 'Escribir' }));
		fireEvent.change(screen.getByRole('textbox'), {
			target: { value: 'María José Contreras Fuentes' },
		});

		expect(pen.fillText).toHaveBeenCalled();
	});

	test('draws again, keeping its strokes, when it changes size', () => {
		const sizes = mockResizeObserver();
		const pen = mockCanvas();

		render(<SignaturePad />);
		draw([
			[10, 10],
			[20, 20],
		]);
		pen.lineTo.mockClear();
		vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
			200,
		);
		act(() => sizes.resize());

		expect(canvas()).toHaveProperty('width', 200);
		expect(pen.lineTo).toHaveBeenCalledOnce();
	});

	test('is a field: named, described and marked by its Field, its image sent with the form', () => {
		mockCanvas();

		render(
			<form aria-label='Consentimiento'>
				<Field
					error='Falta la firma del trabajador'
					label='Firma del trabajador'
					required
				>
					<SignaturePad name='signature' />
				</Field>
			</form>,
		);

		const pad = screen.getByRole('group', {
			name: /Firma del trabajador/u,
		});

		expect(pad).toHaveAccessibleDescription(
			'Falta la firma del trabajador',
		);
		expect(pad).toHaveAttribute('data-invalid');

		draw([
			[10, 10],
			[20, 20],
		]);

		expect(
			new FormData(screen.getByRole<HTMLFormElement>('form')).get(
				'signature',
			),
		).toBe(IMAGE);
	});

	test('takes the texts given and passes its class and ref', () => {
		mockCanvas();
		const ref = createRef<HTMLDivElement>();

		render(
			<SignaturePad
				className='extra'
				labels={{ clear: 'Borrar', signature: undefined }}
				ref={ref}
			/>,
		);

		const pad = screen.getByRole('group', { name: 'Firma' });

		expect(
			screen.getByRole('button', { name: 'Borrar' }),
		).toBeInTheDocument();
		expect(pad).toHaveClass('extra');
		expect(ref.current).toBe(pad);
	});

	test('draws nothing where the canvas has no context', () => {
		const onChange = vi.fn();

		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
			null,
		);
		render(<SignaturePad onChange={onChange} />);
		draw([
			[10, 10],
			[20, 20],
		]);

		expect(onChange).toHaveBeenCalledWith(
			expect.stringMatching(/^data:image\/png/u),
		);
	});
});
