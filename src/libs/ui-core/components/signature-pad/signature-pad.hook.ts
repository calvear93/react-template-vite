import {
	type PointerEvent,
	useEffectEvent,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import {
	fitScale,
	type Point,
	type Size,
	type Stroke,
	traceStroke,
	typedFontSize,
} from './signature-pad.model.ts';

/** How the person signs: drawing it, or typing their name. */
export type SignatureMode = 'draw' | 'type';

/** The ink of the image sent: dark on a transparent ground, whatever the theme of the screen. */
const EXPORT_INK = 'black';

/** The largest letters of a typed name, as a share of the height of the pad. */
const TYPED_SIZE = 0.42;

/** The size of a canvas as the page lays it out. */
const sizeOf = (node: HTMLCanvasElement): Size => ({
	height: node.clientHeight,
	width: node.clientWidth,
});

/** What a pad holds, to draw it anywhere. */
interface Drawing {
	drawn: Size | undefined;
	mode: SignatureMode;
	strokes: readonly Stroke[];
	typed: string;
}

/**
 * Draws a signature in a canvas: its strokes (scaled to the size it has now) or
 * the typed name, in the ink and the letters given.
 *
 * @param node - the canvas, its backing store already sized
 * @param drawing - what to draw
 * @param look - the ink, the width of a stroke, the family of the letters and the pixel ratio
 * @param size - the size of the pad, in CSS pixels
 */
const paint = (
	node: HTMLCanvasElement,
	{ drawn, mode, strokes, typed }: Drawing,
	look: { family: string; ink: string; ratio: number; width: number },
	size: Size,
) => {
	const pen = node.getContext('2d');

	if (!pen) return;

	pen.setTransform(1, 0, 0, 1, 0, 0);
	pen.clearRect(0, 0, node.width, node.height);
	pen.fillStyle = look.ink;
	pen.strokeStyle = look.ink;

	if (mode === 'type') {
		const name = typed.trim();
		const max = Math.round(size.height * TYPED_SIZE);

		if (!name) return;

		pen.setTransform(look.ratio, 0, 0, look.ratio, 0, 0);
		pen.font = `italic ${max}px ${look.family}`;

		const fontSize = typedFontSize(
			pen.measureText(name).width,
			max,
			size.width,
		);

		pen.font = `italic ${fontSize}px ${look.family}`;
		pen.textAlign = 'center';
		pen.textBaseline = 'alphabetic';
		pen.fillText(name, size.width / 2, size.height * 0.7);

		return;
	}

	const scale = drawn ? fitScale(drawn, size) : 1;

	pen.setTransform(look.ratio * scale, 0, 0, look.ratio * scale, 0, 0);
	pen.lineCap = 'round';
	pen.lineJoin = 'round';
	pen.lineWidth = look.width;

	for (const stroke of strokes) traceStroke(pen, stroke, look.width / 2);
};

/** The middle of two points: where a curve of a stroke ends and the next one starts. */
const middleOf = (a: Point, b: Point): Point => ({
	x: (a.x + b.x) / 2,
	y: (a.y + b.y) / 2,
});

/**
 * Draws the curves of a stroke that its new points settled, over what the canvas
 * shows: the same ones `traceStroke` draws for the whole stroke. The curve through
 * a point ends in the middle of the way to the next one, so the last point of the
 * stroke settles none: the ink follows the pen half a step behind, and the stroke
 * is drawn whole once it ends. The pen keeps the look of the last `paint`.
 *
 * @param node - the canvas
 * @param stroke - the points of the stroke so far
 * @param settled - how many of its curves are drawn already
 *
 * @returns how many are drawn now
 */
const paintSettled = (
	node: HTMLCanvasElement,
	stroke: Stroke,
	settled: number,
) => {
	// the curve through the point `index` needs the next one
	const last = stroke.length - 2;
	const pen = node.getContext('2d');

	if (!pen || last <= settled) return settled;

	const start =
		settled === 0
			? stroke[0]
			: middleOf(stroke[settled], stroke[settled + 1]);

	pen.beginPath();
	pen.moveTo(start.x, start.y);

	for (let index = settled + 1; index <= last; index += 1) {
		const end = middleOf(stroke[index], stroke[index + 1]);

		pen.quadraticCurveTo(stroke[index].x, stroke[index].y, end.x, end.y);
	}

	pen.stroke();

	return last;
};

/**
 * The state of a SignaturePad: its strokes (in CSS pixels of the size the pad had
 * when the first one was drawn), the typed name, and the mode. A pen, a finger or
 * a mouse draws through Pointer Events, captured to the canvas while pressed; each
 * stroke that ends, an undo, a clear or a name typed sends `onValueChange` the PNG of
 * the signature (dark ink on a transparent ground), or `null` when there is none.
 * The canvas is drawn at the pixel ratio of the screen and drawn again whenever it
 * changes size, the drawing scaled to fit. While the pen moves only what it adds
 * is drawn; the whole pad is drawn again when a stroke starts or ends, on an undo,
 * a clear and a change of size.
 *
 * @param options - whether it takes strokes, the width of a stroke and who hears the changes
 *
 * @returns the canvas ref, the handlers of the pen, the state and its actions
 */
export const useSignaturePad = ({
	disabled,
	inkWidth,
	onValueChange,
}: {
	disabled: boolean;
	inkWidth: number;
	onValueChange?: (dataUrl: string | null) => void;
}) => {
	const canvas = useRef<HTMLCanvasElement>(null);
	// the stroke being drawn: in a ref, so a move draws without a render
	const current = useRef<Point[] | undefined>(undefined);
	// how many curves of that stroke are on the canvas already
	const settled = useRef(0);
	const [drawing, setDrawing] = useState<Drawing>({
		drawn: undefined,
		mode: 'draw',
		strokes: [],
		typed: '',
	});
	// the image of the last change, for the form
	const [dataUrl, setDataUrl] = useState<string | null>(null);
	const isEmpty =
		drawing.mode === 'type'
			? drawing.typed.trim() === ''
			: drawing.strokes.length === 0;

	const lookOf = (node: HTMLCanvasElement, ink?: string) => {
		const style = getComputedStyle(node);

		return {
			family: style.fontFamily || 'serif',
			ink: ink ?? style.color,
			ratio: globalThis.devicePixelRatio || 1,
			width: inkWidth,
		};
	};

	/** Draws the pad as it is, the stroke being drawn included. */
	const repaint = (next: Drawing = drawing) => {
		const node = canvas.current;

		if (!node) return;

		const strokes = current.current
			? [...next.strokes, current.current]
			: next.strokes;

		paint(node, { ...next, strokes }, lookOf(node), sizeOf(node));
	};

	// a resize draws what the pad holds at the time
	const refit = useEffectEvent(() => repaint());

	/** The PNG of a drawing, in the ink of a document. */
	const exportOf = (next: Drawing) => {
		const node = canvas.current;
		const hasContent =
			next.mode === 'type'
				? next.typed.trim() !== ''
				: next.strokes.length > 0;

		if (!node || !hasContent) return null;

		const copy = document.createElement('canvas');

		copy.width = node.width;
		copy.height = node.height;
		paint(copy, next, lookOf(node, EXPORT_INK), sizeOf(node));

		return copy.toDataURL('image/png');
	};

	const change = (next: Drawing) => {
		const image = exportOf(next);

		setDrawing(next);
		setDataUrl(image);
		repaint(next);
		onValueChange?.(image);
	};

	// the backing store follows the size of the canvas and the pixel ratio of the screen
	useLayoutEffect(() => {
		const node = canvas.current;

		if (!node) return;

		const fit = () => {
			const ratio = globalThis.devicePixelRatio || 1;

			node.width = Math.round(node.clientWidth * ratio);
			node.height = Math.round(node.clientHeight * ratio);
			refit();
		};

		fit();

		if (typeof ResizeObserver !== 'function') return;

		const sizes = new ResizeObserver(fit);

		sizes.observe(node);

		return () => sizes.disconnect();
	}, []);

	const pointOf = (event: PointerEvent<HTMLCanvasElement>): Point => {
		const box = event.currentTarget.getBoundingClientRect();

		return { x: event.clientX - box.left, y: event.clientY - box.top };
	};

	const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
		if (disabled || drawing.mode !== 'draw') return;
		// a mouse draws with its main button only
		if (event.pointerType === 'mouse' && event.button !== 0) return;

		event.preventDefault();
		event.currentTarget.setPointerCapture?.(event.pointerId);
		current.current = [pointOf(event)];
		settled.current = 0;
		// the whole pad, once per stroke: it takes the ink of the theme of now, and
		// leaves the pen ready for what the moves add
		repaint();
	};

	const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
		const stroke = current.current;

		if (!stroke) return;

		// the points the browser merged into this event: a fast pen keeps its shape
		const events = event.nativeEvent.getCoalescedEvents?.() ?? [];

		if (events.length > 0) {
			const box = event.currentTarget.getBoundingClientRect();

			for (const each of events)
				stroke.push({
					x: each.clientX - box.left,
					y: each.clientY - box.top,
				});
		} else stroke.push(pointOf(event));

		// only what these points add: a long signature costs the same at every move
		settled.current = paintSettled(
			event.currentTarget,
			stroke,
			settled.current,
		);
	};

	const handlePointerEnd = () => {
		const stroke = current.current;
		const node = canvas.current;

		if (!stroke || !node) return;

		current.current = undefined;
		change({
			...drawing,
			drawn: drawing.drawn ?? sizeOf(node),
			strokes: [...drawing.strokes, stroke],
		});
	};

	return {
		canvas,
		isEmpty,
		mode: drawing.mode,
		strokes: drawing.strokes.length,
		typed: drawing.typed,
		/** The PNG data URL of the signature, '' without one. */
		value: dataUrl ?? '',
		handlers: {
			onPointerCancel: handlePointerEnd,
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: handlePointerEnd,
		},
		setMode: (mode: SignatureMode) => change({ ...drawing, mode }),
		setTyped: (typed: string) => change({ ...drawing, typed }),
		clear: () =>
			change(
				drawing.mode === 'type'
					? { ...drawing, typed: '' }
					: { ...drawing, drawn: undefined, strokes: [] },
			),
		undo: () => {
			const strokes = drawing.strokes.slice(0, -1);

			change({
				...drawing,
				drawn: strokes.length > 0 ? drawing.drawn : undefined,
				strokes,
			});
		},
	};
};
