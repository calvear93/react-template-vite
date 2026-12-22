import { afterEach, describe, expect, test } from 'vitest';
import { mockRect } from '../../__mocks__/rect.mock.ts';
import { handOver, setOrigin, sightOf } from './tooltip.motion.ts';

const HEIGHT = 40;

/** A bubble placed on the page: its box, and the bubble inside it. */
const bubbleAt = (left: number, top: number, side = 'top', width = 100) => {
	const node = document.createElement('div');

	node.dataset.side = side;
	node.append(document.createElement('span'));
	document.body.append(node);
	mockRect(node, { height: HEIGHT, left, top, width });
	Object.defineProperties(node, {
		offsetHeight: { value: HEIGHT },
		offsetLeft: { value: left },
		offsetTop: { value: top },
		offsetWidth: { value: width },
	});

	return node;
};

/** The same, on its way out. */
const leavingAt = (left: number, top: number, side?: string) => {
	const node = bubbleAt(left, top, side);

	node.dataset.leaving = 'true';

	return node;
};

const isGliding = (node: HTMLElement) => 'gliding' in node.dataset;
const isHanded = (node: HTMLElement) => 'handed' in node.dataset;

afterEach(() => document.body.replaceChildren());

describe(sightOf, () => {
	test('says where the bubble is, and nothing once it left the page', () => {
		const node = bubbleAt(100, 200);

		expect(sightOf(node)).toMatchObject({
			node,
			side: 'top',
			x: 150,
			y: 240,
		});

		node.remove();

		expect(sightOf(node)).toBeUndefined();
		expect(sightOf(null)).toBeUndefined();
	});

	test('says nothing of a bubble that is not drawn', () => {
		const node = bubbleAt(100, 200);

		node.style.display = 'none';

		expect(sightOf(node)).toBeUndefined();
	});
});

describe(setOrigin, () => {
	test.each([
		{ origin: '30px', side: 'top' },
		{ origin: '30px', side: 'bottom' },
		{ origin: '-5px', side: 'left' },
		{ origin: '-5px', side: 'right' },
	])('points at the middle of its control ($side)', ({ origin, side }) => {
		const node = bubbleAt(8, 100, side);
		const control = document.createElement('button');

		// the edge of the window pushed the bubble aside: its middle is not the control's
		mockRect(control, { height: 30, left: 18, top: 80, width: 40 });
		setOrigin(node, control);

		expect(node.style.getPropertyValue('--ui-tooltip-origin')).toBe(origin);
	});
});

describe(handOver, () => {
	test('glides from the last one, which is gone at once', () => {
		const last = leavingAt(100, 200);
		const node = bubbleAt(220, 190);

		handOver(sightOf(last), node);

		expect(isGliding(node)).toBeTruthy();
		expect(isHanded(last)).toBeTruthy();
		expect(node.style.getPropertyValue('--ui-tooltip-from')).toBe(
			'-120px 10px',
		);
	});

	test.each([
		{ why: 'it was far away', last: () => leavingAt(600, 200) },
		{
			why: 'it was on another side',
			last: () => leavingAt(100, 200, 'left'),
		},
		{ why: 'it is still open', last: () => bubbleAt(100, 200) },
	])('does not glide when $why', ({ last: create }) => {
		const last = create();
		const node = bubbleAt(220, 200);

		handOver(sightOf(last), node);

		expect(isGliding(node)).toBeFalsy();
		expect(isHanded(last)).toBeFalsy();
	});

	test.each([
		{ from: '0px -50px', left: 100, side: 'right' },
		{ from: '0px -50px', left: 60, side: 'left' },
		{ from: '20px -50px', left: 60, side: 'bottom' },
	])(
		'glides by the edge that touches its control ($side)',
		({ from, left, side }) => {
			const last = leavingAt(100, 200, side);
			const node = bubbleAt(left, 250, side, 140);

			handOver(sightOf(last), node);

			expect(node.style.getPropertyValue('--ui-tooltip-from')).toBe(from);
		},
	);

	test('opened again on its way out it goes on, in sight', () => {
		const node = bubbleAt(100, 200);

		handOver(sightOf(node), node);

		expect(isGliding(node)).toBeTruthy();
		expect(isHanded(node)).toBeFalsy();

		// and with nothing to glide from it comes in as any other
		handOver(undefined, node);

		expect(isGliding(node)).toBeFalsy();
	});
});
