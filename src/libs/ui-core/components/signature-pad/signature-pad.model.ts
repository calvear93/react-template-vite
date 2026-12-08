/** A point of a stroke, in CSS pixels from the top left corner of the pad. */
export interface Point {
	x: number;
	y: number;
}

/** One stroke: the points of the pen from when it touched the pad to when it left it. */
export type Stroke = readonly Point[];

/** A width and a height, in CSS pixels. */
export interface Size {
	height: number;
	width: number;
}

/** What a stroke is drawn with: the part of a canvas context the model uses. */
export type Pen = Pick<
	CanvasRenderingContext2D,
	| 'arc'
	| 'beginPath'
	| 'fill'
	| 'lineTo'
	| 'moveTo'
	| 'quadraticCurveTo'
	| 'stroke'
>;

/**
 * How much a drawing made at one size is scaled to fit another: the same in both
 * directions (a signature is never stretched), as much as the smaller side allows.
 * A pad that grows keeps the drawing as it was; one that shrinks scales it down.
 *
 * @param drawn - the size of the pad when the drawing was made
 * @param size - its size now
 *
 * @returns the scale, at most 1
 */
export const fitScale = (drawn: Size, size: Size) => {
	if (drawn.width <= 0 || drawn.height <= 0) return 1;

	return Math.min(1, size.width / drawn.width, size.height / drawn.height);
};

/**
 * Draws one stroke as a smooth line: a curve through the middle of each pair of
 * points, so the corners of a fast pen are rounded. A press without a move is a
 * dot. The width and colour are the pen's (a constant width: the pressure of a
 * pen is not read).
 *
 * @param pen - the context to draw in
 * @param stroke - the points of the stroke
 * @param dot - the radius of a dot
 */
export const traceStroke = (pen: Pen, stroke: Stroke, dot: number) => {
	const [first, ...rest] = stroke;

	if (!first) return;

	pen.beginPath();

	if (rest.length === 0) {
		pen.arc(first.x, first.y, dot, 0, Math.PI * 2);
		pen.fill();

		return;
	}

	pen.moveTo(first.x, first.y);

	for (const [index, point] of rest.slice(0, -1).entries()) {
		const next = rest[index + 1];

		pen.quadraticCurveTo(
			point.x,
			point.y,
			(point.x + next.x) / 2,
			(point.y + next.y) / 2,
		);
	}

	const last = rest.at(-1) ?? first;

	pen.lineTo(last.x, last.y);
	pen.stroke();
};

/**
 * The size of the letters of a typed name, so it fits the pad: up to `max`, and
 * smaller when the name is too long for the width (with a margin at each side).
 *
 * @param widthAtMax - how wide the name is with letters of `max` pixels
 * @param max - the largest size, in pixels
 * @param width - the width of the pad
 *
 * @returns the size, in pixels
 */
export const typedFontSize = (
	widthAtMax: number,
	max: number,
	width: number,
) => {
	const room = width * 0.9;

	return widthAtMax > room ? Math.floor((max * room) / widthAtMax) : max;
};
