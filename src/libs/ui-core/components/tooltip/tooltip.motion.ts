import { type Box } from '../../internal/position.ts';

/** The farthest a bubble glides, in px: across the page it would be seen flying. */
const REACH = 320;

/** A bubble as it was in sight: how solid, and the point it hangs from. */
export interface Sight {
	node: HTMLElement;
	opacity: string;
	side: string | undefined;
	x: number;
	y: number;
}

/**
 * The point of a box that touches its control: the middle of the edge on that side. Two
 * bubbles of different widths beside a column of controls share it, so they glide straight.
 */
const pointOf = (box: Box, side: string | undefined) => ({
	x:
		box.left +
		(side === 'right' ? 0 : box.width / (side === 'left' ? 1 : 2)),
	y:
		box.top +
		(side === 'bottom' ? 0 : box.height / (side === 'top' ? 1 : 2)),
});

/**
 * How a bubble is seen right now, half way through a movement too.
 *
 * @param node - the box of the bubble
 *
 * @returns its sight, or nothing once it left the page or where no bubble is drawn
 */
export const sightOf = (node: HTMLElement | null): Sight | undefined => {
	if (!node?.isConnected) return undefined;

	const { side } = node.dataset;
	const { display, opacity } = getComputedStyle(node);

	// --ui-tooltip-display: none, as in a side bar that shows its names
	if (display === 'none') return undefined;

	return {
		node,
		opacity,
		side,
		...pointOf(node.getBoundingClientRect(), side),
	};
};

/** Where a box was placed, wherever its animation has it now: what offset* says ignores it. */
const placedBox = (node: HTMLElement): Box => ({
	height: node.offsetHeight,
	left: node.offsetLeft,
	top: node.offsetTop,
	width: node.offsetWidth,
});

/**
 * Tells a bubble the point it grows from: the middle of its control, also when the
 * edge of the window pushed the bubble aside.
 *
 * @param node - the box of the bubble, already placed
 * @param anchor - what it hangs from
 */
export const setOrigin = (node: HTMLElement, anchor: HTMLElement) => {
	const box = anchor.getBoundingClientRect();
	const bubble = node.firstElementChild as HTMLElement;
	const isBeside =
		node.dataset.side === 'left' || node.dataset.side === 'right';
	const origin = isBeside
		? box.top + box.height / 2 - node.offsetTop - bubble.offsetTop
		: box.left + box.width / 2 - node.offsetLeft - bubble.offsetLeft;

	node.style.setProperty('--ui-tooltip-origin', `${origin}px`);
};

/**
 * The last bubble gives way to a new one: near it and on the same side, the new one
 * glides from where the last was, which is gone at once, so there is only one in
 * sight. A bubble that opens again on its way out goes on from how it was.
 *
 * @param last - the last bubble in sight, if there is one still
 * @param node - the box of the new one, already placed
 */
export const handOver = (last: Sight | undefined, node: HTMLElement) => {
	delete node.dataset.gliding;

	// one still open (its control has the focus) stays where it is
	if (!last || (last.node !== node && !('leaving' in last.node.dataset)))
		return;

	const { x, y } = pointOf(placedBox(node), node.dataset.side);
	const [byX, byY] = [last.x - x, last.y - y];

	if (last.side !== node.dataset.side || Math.hypot(byX, byY) > REACH) return;

	node.style.setProperty('--ui-tooltip-from', `${byX}px ${byY}px`);
	node.style.setProperty('--ui-tooltip-from-opacity', last.opacity);
	node.dataset.gliding = '';

	if (last.node !== node) last.node.dataset.handed = '';
};
