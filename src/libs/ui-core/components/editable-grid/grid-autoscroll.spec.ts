import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mockRect } from '../../__mocks__/rect.mock.ts';
import { createAutoScroll } from './grid-autoscroll.ts';

/** A frame of 400px at the top of the page, with more content than it shows. */
const build = (scrollHeight = 2000) => {
	const frame = document.createElement('div');

	mockRect(frame, { height: 400, left: 0, top: 100, width: 600 });
	Object.defineProperties(frame, {
		clientHeight: { value: 400 },
		scrollHeight: { value: scrollHeight },
	});

	const onStep = vi.fn();
	const scroller = createAutoScroll(frame, { onStep, inset: () => 40 });

	return { frame, onStep, scroller };
};

describe(createAutoScroll, () => {
	// hooks
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	// tests
	test('scrolls down while the pointer is near the bottom edge, a step per frame', () => {
		const { frame, onStep, scroller } = build();

		scroller.update(300, 495);
		vi.advanceTimersToNextFrame();

		const first = frame.scrollTop;

		expect(first).toBeGreaterThan(0);
		// the drag is told where the pointer is, kept inside the grid
		expect(onStep).toHaveBeenLastCalledWith(300, 495);

		vi.advanceTimersToNextFrame();

		expect(frame.scrollTop).toBeGreaterThan(first);

		scroller.stop();
		vi.advanceTimersToNextFrame();

		expect(onStep).toHaveBeenCalledTimes(2);
	});

	test('scrolls up while the pointer is near the head, and takes a pointer out of the grid to its edge', () => {
		const { frame, onStep, scroller } = build();

		frame.scrollTop = 500;
		scroller.update(300, 20);
		vi.advanceTimersToNextFrame();

		expect(frame.scrollTop).toBeLessThan(500);
		// under the head (100 + 40), not above the grid
		expect(onStep).toHaveBeenLastCalledWith(300, 141);

		scroller.stop();
	});

	test('scrolls nothing while the pointer is away from the edges', () => {
		const { frame, onStep, scroller } = build();

		scroller.update(300, 300);
		vi.advanceTimersToNextFrame();

		expect(frame.scrollTop).toBe(0);
		expect(onStep).not.toHaveBeenCalled();

		// a new move asks again
		scroller.update(300, 499);
		vi.advanceTimersToNextFrame();

		expect(frame.scrollTop).toBeGreaterThan(0);

		scroller.stop();
	});

	test('scrolls nothing when every row is in sight, or at the end of the scroll', () => {
		const short = build(400);

		short.scroller.update(300, 499);
		vi.advanceTimersToNextFrame();

		expect(short.onStep).not.toHaveBeenCalled();

		const { frame, onStep, scroller } = build();

		// the browser keeps the scroll where it is: nothing moved
		Object.defineProperty(frame, 'scrollTop', {
			set: vi.fn(),
			get: () => 0,
		});
		scroller.update(300, 499);
		vi.advanceTimersToNextFrame();

		expect(onStep).not.toHaveBeenCalled();
	});
});
