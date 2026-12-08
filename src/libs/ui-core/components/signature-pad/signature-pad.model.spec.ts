import { describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import {
	fitScale,
	type Pen,
	traceStroke,
	typedFontSize,
} from './signature-pad.model.ts';

inChile();

const fakePen = () =>
	({
		arc: vi.fn(),
		beginPath: vi.fn(),
		fill: vi.fn(),
		lineTo: vi.fn(),
		moveTo: vi.fn(),
		quadraticCurveTo: vi.fn(),
		stroke: vi.fn(),
	}) satisfies Pen;

describe(fitScale, () => {
	test.each([
		[{ height: 160, width: 400 }, { height: 160, width: 400 }, 1],
		[{ height: 160, width: 400 }, { height: 160, width: 600 }, 1],
		[{ height: 160, width: 400 }, { height: 160, width: 200 }, 0.5],
		[{ height: 160, width: 400 }, { height: 80, width: 400 }, 0.5],
		[{ height: 0, width: 0 }, { height: 160, width: 400 }, 1],
	])('%o drawn, %o now: %d', (drawn, size, scale) => {
		expect(fitScale(drawn, size)).toBe(scale);
	});
});

describe(traceStroke, () => {
	test('draws nothing without points', () => {
		const pen = fakePen();

		traceStroke(pen, [], 1);

		expect(pen.beginPath).not.toHaveBeenCalled();
	});

	test('draws a press without a move as a dot', () => {
		const pen = fakePen();

		traceStroke(pen, [{ x: 10, y: 20 }], 1.5);

		expect(pen.arc).toHaveBeenCalledWith(10, 20, 1.5, 0, Math.PI * 2);
		expect(pen.fill).toHaveBeenCalledOnce();
		expect(pen.stroke).not.toHaveBeenCalled();
	});

	test('draws a line of two points straight', () => {
		const pen = fakePen();

		traceStroke(
			pen,
			[
				{ x: 0, y: 0 },
				{ x: 10, y: 10 },
			],
			1,
		);

		expect(pen.moveTo).toHaveBeenCalledWith(0, 0);
		expect(pen.quadraticCurveTo).not.toHaveBeenCalled();
		expect(pen.lineTo).toHaveBeenCalledWith(10, 10);
		expect(pen.stroke).toHaveBeenCalledOnce();
	});

	test('rounds the corners through the middle of each pair of points', () => {
		const pen = fakePen();

		traceStroke(
			pen,
			[
				{ x: 0, y: 0 },
				{ x: 10, y: 0 },
				{ x: 10, y: 10 },
				{ x: 20, y: 10 },
			],
			1,
		);

		expect(pen.quadraticCurveTo.mock.calls).toStrictEqual([
			[10, 0, 10, 5],
			[10, 10, 15, 10],
		]);
		expect(pen.lineTo).toHaveBeenCalledWith(20, 10);
	});
});

describe(typedFontSize, () => {
	test('keeps the largest size while the name fits', () => {
		expect(typedFontSize(300, 48, 400)).toBe(48);
	});

	test('makes the letters smaller for a long name', () => {
		expect(typedFontSize(720, 48, 400)).toBe(24);
	});
});
