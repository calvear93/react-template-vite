import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
	dragToast,
	enterToast,
	glideToasts,
	holdPlace,
	leaveToast,
	measureToasts,
	springEasing,
	TOAST_MOTION,
	type ToastMotion,
	toastMotion,
	toastOffset,
} from './toast.motion.ts';

const WIDTH = 300;

/** Where a region at the right of a page of 1280px is. */
const RIGHT = 964;

/** A region at the right of the page (or at its left) with some toasts. */
const setUp = (count = 1, left = RIGHT) => {
	const region = document.createElement('div');
	const toasts = Array.from({ length: count }, () => {
		const toast = document.createElement('div');

		toast.append(document.createElement('button'));
		region.append(toast);

		return toast;
	});

	document.body.append(region);
	vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(
		1280,
	);
	vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(
		WIDTH,
	);
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
		function box(this: HTMLElement) {
			// each toast is 70px under the one before
			const row = Math.max(0, toasts.indexOf(this as HTMLDivElement));
			const index = this.isConnected ? row : 0;

			return new DOMRect(left, index * 70, WIDTH, 60);
		},
	);

	return { region, toast: toasts[0] as HTMLDivElement, toasts };
};

describe('the motion of a toast', () => {
	// mocks
	const animate = vi.fn(() => ({ cancel: vi.fn() }));

	// hooks
	beforeEach(() => {
		vi.spyOn(HTMLElement.prototype, 'animate').mockImplementation(
			animate as never,
		);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		animate.mockClear();
		document.body.replaceChildren();
	});

	// tests
	describe(toastMotion, () => {
		test('gives the values of the kit, or those given', () => {
			expect(toastMotion()).toStrictEqual({
				animation: 'slide',
				bounce: 0.25,
				duration: 400,
				travel: 'full',
			});
			expect(toastMotion(null)).toStrictEqual(TOAST_MOTION);
			expect(
				toastMotion({ animation: 'pop', bounce: 0.5 }),
			).toStrictEqual({ ...TOAST_MOTION, animation: 'pop', bounce: 0.5 });
		});

		test('takes a number out of its range to the nearest end, and skips what is not known', () => {
			expect(
				toastMotion({ bounce: 3, duration: 99_999, travel: -20 }),
			).toStrictEqual({
				animation: 'slide',
				bounce: 1,
				duration: 2000,
				travel: 0,
			});
			expect(
				toastMotion({
					animation: 'spin',
					bounce: Number.NaN,
					duration: '400',
					travel: 'far',
				} as unknown as Partial<ToastMotion>),
			).toStrictEqual(TOAST_MOTION);
		});
	});

	test.each([
		{ given: undefined, offset: { x: 16, y: 16 } },
		{ given: 0, offset: { x: 0, y: 0 } },
		{ given: 24, offset: { x: 24, y: 24 } },
		{ given: { y: 72 }, offset: { x: 16, y: 72 } },
		{ given: { x: -5, y: 900 }, offset: { x: 0, y: 200 } },
	])('the offset $given is $offset', ({ given, offset }) => {
		expect(toastOffset(given)).toStrictEqual(offset);
	});

	describe(springEasing, () => {
		test.each([0.02, 0.1, 0.3])(
			'goes %s past its end once, and settles there',
			(overshoot) => {
				vi.stubGlobal('CSS', { supports: () => true });

				const points = springEasing(overshoot)
					.replaceAll(/^linear\(|\)$/gu, '')
					.split(', ')
					.map(Number);
				const top = Math.max(...points) - 1;

				expect(points[0]).toBe(0);
				expect(points.at(-1)).toBe(1);
				expect(top).toBeGreaterThan(overshoot * 0.85);
				expect(top).toBeLessThanOrEqual(overshoot * 1.01);
				// no jump at the end
				expect(Math.abs((points.at(-2) ?? 0) - 1)).toBeLessThan(0.01);
			},
		);

		test('without bounce, or without linear(), is a plain curve', () => {
			expect(springEasing(0)).toMatch(/^cubic-bezier/u);

			vi.stubGlobal('CSS', { supports: () => false });

			expect(springEasing(0.1)).toBe('cubic-bezier(0.34, 1.40, 0.64, 1)');
		});
	});

	describe('its way in and out', () => {
		test.each([
			{ from: 80, left: RIGHT, travel: 80 },
			{ from: -80, left: 0, travel: 80 },
			{ from: -(WIDTH + 16), left: 0, travel: 'full' as const },
		])(
			'slides $travel from the side it is nearest to',
			({ from, left, travel }) => {
				const { toast } = setUp(1, left);

				enterToast(toast, { ...TOAST_MOTION, travel });

				expect(toast.dataset.entering).toBe('slide');
				expect(toast.style.getPropertyValue('--ui-toast-from')).toBe(
					`${from}px`,
				);
			},
		);

		test('is over with its longest animation, not with the fade before it', () => {
			const { toast } = setUp();
			const end = (elapsedTime: number) =>
				toast.dispatchEvent(
					Object.assign(new Event('animationend'), { elapsedTime }),
				);

			enterToast(toast, TOAST_MOTION);
			end(0.2);

			expect(toast.dataset.entering).toBe('slide');

			end(0.4);

			expect(toast.dataset.entering).toBeUndefined();
		});

		test('does not move with none, nor with less motion asked', () => {
			const { toast } = setUp();

			enterToast(toast, { ...TOAST_MOTION, animation: 'none' });

			expect(toast.dataset.entering).toBeUndefined();

			toast.style.setProperty('--ui-duration-normal', '0s');
			enterToast(toast, TOAST_MOTION);
			leaveToast(toast, TOAST_MOTION);

			expect(toast.dataset.entering).toBeUndefined();
			expect(toast.dataset.exit).toBe('none');
		});

		test('leaves in half the time, or at the speed of the flick', () => {
			const { toast } = setUp();
			const time = () =>
				toast.style.getPropertyValue('--ui-toast-duration');

			leaveToast(toast, { ...TOAST_MOTION, animation: 'pop' });

			expect(toast.dataset.exit).toBe('pop');
			expect(time()).toBe('200ms');

			leaveToast(
				toast,
				{ ...TOAST_MOTION, animation: 'pop' },
				{ speed: 9 },
			);

			expect(toast.dataset.exit).toBe('slide');
			expect(time()).toBe('120ms');
		});
	});

	describe('the others', () => {
		test('glide to their new place when one leaves', () => {
			const { region, toasts } = setUp(3);
			const places = measureToasts(region);
			const [first, second] = toasts as [HTMLDivElement, HTMLDivElement];

			// the first one goes: the box of the second is where the first was
			second.dataset.leaving = 'true';
			places.set(first, new DOMRect(0, 70, WIDTH, 60));
			glideToasts(region, TOAST_MOTION, places);

			// neither the one that leaves, nor the one that did not move
			expect(animate).toHaveBeenCalledOnce();
			expect(animate).toHaveBeenCalledWith(
				{ composite: 'add', translate: ['0 70px', '0 0'] },
				expect.objectContaining({ duration: 400 }),
			);
		});

		test('do not glide with none', () => {
			const { region, toast } = setUp();

			glideToasts(
				region,
				{ ...TOAST_MOTION, animation: 'none' },
				new Map([[toast, new DOMRect(0, 300, WIDTH, 60)]]),
			);

			expect(animate).not.toHaveBeenCalled();
		});

		test.each([
			{ isAtBottom: false, side: 'top' as const, value: '70px' },
			{ isAtBottom: true, side: 'bottom' as const, value: '-70px' },
		])(
			'take the place of the one that leaves, held from the $side',
			({ isAtBottom, side, value }) => {
				const { region, toasts } = setUp(2);
				const second = toasts[1] as HTMLElement;

				holdPlace(second, region, isAtBottom);

				expect(second).toHaveStyle({ position: 'absolute' });
				expect(second).toHaveStyle({ [side]: value });
			},
		);
	});

	describe(dragToast, () => {
		const onDismiss = vi.fn();
		const onDrag = vi.fn();
		let now = 0;

		beforeEach(() => {
			now = 1000;
			vi.spyOn(performance, 'now').mockImplementation(() => now);
			onDismiss.mockClear();
			onDrag.mockClear();
		});

		/** A move has the button down, as in a drag, unless `buttons` says otherwise. */
		const point = (
			target: Element,
			type: string,
			x: number,
			y = 0,
			buttons = type === 'pointermove' ? 1 : 0,
		) =>
			target.dispatchEvent(
				new PointerEvent(type, {
					pointerId: 1,
					bubbles: true,
					button: 0,
					buttons,
					cancelable: true,
					clientX: x,
					clientY: y,
					isPrimary: true,
				}),
			);

		/** Drags a toast through some places, one every `step` ms. */
		const pull = (toast: HTMLElement, places: number[], step = 200) => {
			point(toast, 'pointerdown', 0);

			for (const x of places) {
				now += step;
				point(toast, 'pointermove', x);
			}
		};

		const setUpDrag = (left?: number) => {
			const { toast } = setUp(1, left);
			const stop = dragToast(toast, {
				onDismiss,
				onDrag,
				getMotion: () => TOAST_MOTION,
			});

			return { stop, toast };
		};

		test.each([
			{ left: RIGHT, places: [20, 60, 120] },
			{ left: 0, places: [-20, -60, -120] },
		])(
			'follows the pointer, and goes away past a third of its width',
			({ left, places }) => {
				const { toast } = setUpDrag(left);

				pull(toast, places);

				expect(onDrag).toHaveBeenCalledExactlyOnceWith(true);
				expect(toast.dataset.dragging).toBe('true');
				expect(toast).toHaveStyle({ translate: `${places[2]}px 0` });

				point(toast, 'pointerup', places[2] ?? 0);

				expect(onDismiss).toHaveBeenCalledOnce();
			},
		);

		test('goes back when it is let go before, or the drag is called off', () => {
			const { toast } = setUpDrag();

			pull(toast, [20, 80]);
			point(toast, 'pointerup', 80);

			expect(toast).toHaveStyle({ translate: '' });
			expect(animate).toHaveBeenCalledWith(
				{ translate: ['80px 0', '0 0'] },
				expect.objectContaining({ duration: 400 }),
			);
			expect(onDrag).toHaveBeenLastCalledWith(false);

			pull(toast, [20, 200]);
			point(toast, 'pointercancel', 200);

			expect(onDismiss).not.toHaveBeenCalled();
		});

		test('goes back at once with less motion asked', () => {
			const { toast } = setUpDrag();

			toast.style.setProperty('--ui-duration-normal', '0s');
			pull(toast, [20, 80]);
			point(toast, 'pointerup', 80);

			expect(toast).toHaveStyle({ translate: '' });
			expect(animate).not.toHaveBeenCalled();
		});

		test('a flick takes it away from less, unless it stopped before', () => {
			const { toast } = setUpDrag();

			pull(toast, [20, 50], 10);
			now += 500;
			point(toast, 'pointerup', 50);

			expect(onDismiss).not.toHaveBeenCalled();

			pull(toast, [10, 30, 50], 10);
			point(toast, 'pointerup', 50);

			expect(onDismiss).toHaveBeenCalledExactlyOnceWith({
				speed: expect.closeTo(50 / 30) as number,
			});
		});

		test('a flick so quick that it is one single move takes it away too', () => {
			const { toast } = setUpDrag();

			pull(toast, [60], 40);
			point(toast, 'pointerup', 60);

			expect(onDismiss).toHaveBeenCalledExactlyOnceWith({ speed: 1.5 });
		});

		test('resists to the other side, and stays however far it is pulled', () => {
			const { toast } = setUpDrag();

			pull(toast, [-50, -280]);

			const moved = Number.parseFloat(toast.style.translate);

			expect(moved).toBeLessThan(0);
			expect(moved).toBeGreaterThan(-WIDTH * 0.35);

			point(toast, 'pointerup', -280);

			expect(onDismiss).not.toHaveBeenCalled();
		});

		test('a click, a scroll, its button or two clicks drag nothing', () => {
			const { toast } = setUpDrag();
			const select = () => {
				const event = new Event('selectstart', { cancelable: true });

				toast.dispatchEvent(event);

				return event.defaultPrevented;
			};

			pull(toast, [3, 4]);

			expect(select()).toBe(true);

			point(toast, 'pointerup', 4);
			point(toast, 'pointerdown', 0);
			point(toast, 'pointermove', 20, 60);
			point(toast, 'pointercancel', 20);
			point(toast.firstElementChild as Element, 'pointerdown', 0);
			point(toast, 'pointermove', 90);
			point(toast, 'pointerdown', 0);
			toast.dispatchEvent(new MouseEvent('mousedown', { detail: 2 }));

			expect(select()).toBe(false);

			point(toast, 'pointermove', 90);

			expect(onDrag).not.toHaveBeenCalled();
		});

		test('drags nothing when it comes back after a press released outside', () => {
			const { toast } = setUpDrag();

			pull(toast, [3]);
			// released outside: no pointerup comes, and the next move has no button down
			point(toast, 'pointermove', 60, 0, 0);
			point(toast, 'pointermove', 90);

			expect(onDrag).not.toHaveBeenCalled();
			expect(toast).toHaveStyle({ translate: '' });
		});

		test('goes back when a drag loses its button without an end', () => {
			const { toast } = setUpDrag();

			pull(toast, [20, 200]);
			point(toast, 'pointermove', 210, 0, 0);

			expect(toast.dataset.dragging).toBeUndefined();
			expect(toast).toHaveStyle({ translate: '' });
			expect(onDrag).toHaveBeenLastCalledWith(false);
			expect(onDismiss).not.toHaveBeenCalled();
		});

		test('drags nothing once it stops listening', () => {
			const { stop, toast } = setUpDrag();

			stop();
			pull(toast, [60, 200]);

			expect(onDrag).not.toHaveBeenCalled();
		});
	});
});
