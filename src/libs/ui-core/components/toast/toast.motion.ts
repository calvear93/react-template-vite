// How a toast moves: the values of its animation, the curve its bounce gives, its way in and out, the
// drag that takes it away and the glide of the others to their new place. No React here.
// The variables and the data-* attributes it writes are those of Toaster.module.css.

/** The animations of a toast: from its side, growing, fading, or none. */
export const TOAST_ANIMATIONS = ['slide', 'pop', 'fade', 'none'] as const;

export interface ToastMotion {
	/** `slide` comes from its side, `pop` grows, `fade` only fades. */
	animation: (typeof TOAST_ANIMATIONS)[number];
	/** How much it goes past its place before it settles: from 0 (nothing) to 1 (32px). */
	bounce: number;
	/** Milliseconds of its way in, up to 2000. The way out is shorter. */
	duration: number;
	/** What `slide` goes through to its place, in px, or `full`: from out of the screen. */
	travel: number | 'full';
}

/** What a toast keeps from the edges of the screen, in px. */
export interface ToastOffset {
	/** From the left or the right. */
	x: number;
	/** From the top or the bottom. */
	y: number;
}

/** What moves a toast when nobody says otherwise: it comes from its side with a subtle bounce. */
export const TOAST_MOTION: ToastMotion = {
	animation: 'slide',
	bounce: 0.25,
	duration: 400,
	travel: 'full',
};

/** What the toasts keep from the edges of the screen, in px, and the most they may. */
export const TOAST_OFFSET = 16;
const MAX_OFFSET = 200;

/** How far past its place the strongest bounce takes a toast, in px. */
const MAX_OVERSHOOT = 32;

/** The size a toast grows from (pop), and how far past its own size the strongest bounce goes. */
const POP_FROM = 0.8;
const MAX_GROWTH = 0.16;

/** The way out takes this part of the way in, and never longer than this (ms). */
const LEAVE_PART = 0.5;
const LEAVE_MAX = 250;

/** What the pointer moves before it is a drag and not a click (px). */
const DRAG_START = 6;

/** The part of its width a toast is dragged to go away, or the speed (px/ms) of a flick. */
const DRAG_PART = 1 / 3;
const FLICK_SPEED = 0.5;
const FLICK_MIN = 20;

/** The speed of a flick is that of its last moment (ms): a drag that stopped is not one. */
const SPEED_WINDOW = 100;

const between = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));

const numberOr = <Fallback>(value: unknown, fallback: Fallback, max: number) =>
	typeof value === 'number' && Number.isFinite(value)
		? between(value, 0, max)
		: fallback;

/**
 * The motion of a toast: what is given over a base. A number out of its range is taken to the
 * nearest end, and what is not known is that of the base.
 *
 * @param given - the values asked for
 * @param base - the values of what is not given: those of the kit by default
 *
 * @returns every value of the motion
 */
export const toastMotion = (
	given?: Partial<ToastMotion> | null,
	base: ToastMotion = TOAST_MOTION,
): ToastMotion => {
	const { animation, bounce, duration, travel } = given ?? {};

	return {
		bounce: numberOr(bounce, base.bounce, 1),
		duration: numberOr(duration, base.duration, 2000),
		animation:
			animation && TOAST_ANIMATIONS.includes(animation)
				? animation
				: base.animation,
		travel:
			travel === 'full' ? 'full' : numberOr(travel, base.travel, 1000),
	};
};

/**
 * What the toasts keep from the edges of the screen, from 0 to 200px.
 *
 * @param given - a number for both sides, or each one; 16 for what is not given
 *
 * @returns what they keep from each side
 */
export const toastOffset = (
	given?: Partial<ToastOffset> | number | null,
): ToastOffset => {
	const { x, y } =
		typeof given === 'number' ? { x: given, y: given } : (given ?? {});

	return {
		x: numberOr(x, TOAST_OFFSET, MAX_OFFSET),
		y: numberOr(y, TOAST_OFFSET, MAX_OFFSET),
	};
};

/**
 * The curve of a spring that goes past its end and settles there, as a CSS easing. Without
 * overshoot, or in a browser without `linear()`, a plain curve.
 *
 * @param overshoot - how far it goes past its end, as a part of the way (0.1: a tenth)
 *
 * @returns the easing
 */
export const springEasing = (overshoot: number) => {
	if (overshoot <= 0.001) return 'cubic-bezier(0.32, 0.72, 0, 1)';

	if (
		!globalThis.CSS?.supports?.(
			'animation-timing-function',
			'linear(0, 0.5, 1)',
		)
	)
		return `cubic-bezier(0.34, ${(1 + overshoot * 4).toFixed(2)}, 0.64, 1)`;

	const log = Math.log(Math.min(overshoot, 0.6));
	const damping = -log / Math.hypot(Math.PI, log);
	// still by the end of the curve: what is left of the swing is under a hundredth of it
	const decay = 5.5;
	const swing = (decay / damping) * Math.sqrt(1 - damping ** 2);
	const steps = 32;
	const points = Array.from({ length: steps + 1 }, (_, step) => {
		if (step === steps) return 1;

		const time = step / steps;
		const value =
			1 -
			Math.exp(-decay * time) *
				(Math.cos(swing * time) +
					(decay / swing) * Math.sin(swing * time));

		return Number(value.toFixed(4));
	});

	return `linear(${points.join(', ')})`;
};

/** How far past its end a bounce takes a move of some px, as a part of it. */
const overshootOf = (bounce: number, way: number) =>
	way > 0 ? Math.min((bounce * MAX_OVERSHOOT) / way, bounce / 2) : 0;

/** Whether nothing should move: the person, or the system, asked for less motion. */
const isStill = (element: HTMLElement) =>
	Number.parseFloat(
		getComputedStyle(element).getPropertyValue('--ui-duration-normal'),
	) === 0;

/** The box of the region of a toast, which does not move while the toast comes in or is dragged. */
const regionBox = (toast: HTMLElement) =>
	(toast.parentElement ?? toast).getBoundingClientRect();

/** The side a toast leaves by, the one its region is nearest to: 1 the right, -1 the left. */
const sideOf = (toast: HTMLElement) => {
	const { left, width } = regionBox(toast);

	return left + width / 2 < document.documentElement.clientWidth / 2 ? -1 : 1;
};

/** What a toast moves to be out of the screen by a side, its shadow too, from its own place. */
const wayOut = (toast: HTMLElement, side: number) => {
	const { left, right, width } = regionBox(toast);
	const toEdge =
		side === 1 ? document.documentElement.clientWidth - left : right;

	return Math.max(toEdge, width) + 16;
};

/**
 * Brings a toast in, just put in the page.
 *
 * @param toast - the toast
 * @param motion - how it moves
 */
export const enterToast = (toast: HTMLElement, motion: ToastMotion) => {
	const { animation, bounce, duration, travel } = motion;

	if (animation === 'none' || duration === 0 || isStill(toast)) return;

	const side = sideOf(toast);
	const way = travel === 'full' ? wayOut(toast, side) : travel;
	const overshoot = {
		fade: 0,
		pop: (bounce * MAX_GROWTH) / (1 - POP_FROM),
		slide: overshootOf(bounce, way),
	}[animation];

	toast.style.setProperty('--ui-toast-from', `${side * way}px`);
	toast.style.setProperty('--ui-toast-duration', `${duration}ms`);
	toast.style.setProperty('--ui-toast-easing', springEasing(overshoot));
	toast.dataset.entering = animation;
	toast.addEventListener('animationend', (event) => {
		// its own and the longest one: not the fade that ends before, nor one of what it holds
		if (event.target === toast && event.elapsedTime * 1000 >= duration - 1)
			delete toast.dataset.entering;
	});
};

/**
 * Says to a toast how it goes away, right before it does: by its side, shrinking or fading.
 *
 * @param toast - the toast
 * @param motion - how it moves
 * @param flick - the drag that took it away: it goes on by its side at that speed
 */
export const leaveToast = (
	toast: HTMLElement,
	motion: ToastMotion,
	flick?: Flick,
) => {
	const { animation, duration, travel } = motion;
	const side = sideOf(toast);
	const out = wayOut(toast, side);
	const way = flick || travel === 'full' ? out : travel;
	const time = flick
		? between(out / Math.max(flick.speed, 1.5), 120, LEAVE_MAX)
		: Math.min(duration * LEAVE_PART, LEAVE_MAX);
	const exit = flick ? 'slide' : animation;

	delete toast.dataset.entering;
	toast.style.setProperty('--ui-toast-from', `${side * way}px`);
	toast.style.setProperty('--ui-toast-duration', `${time}ms`);
	toast.dataset.exit = isStill(toast) ? 'none' : exit;
};

/** The moves under way that JavaScript started: the last glide of a toast, and its way back. */
const glides = new WeakMap<Element, Animation>();
const returns = new WeakMap<Element, Animation>();

const middleOf = ({ height, top }: DOMRect) => top + height / 2;

/**
 * Where the toasts of a region are, before one comes or goes.
 *
 * @param region - the region
 *
 * @returns the box of each one that is not leaving
 */
export const measureToasts = (region: HTMLElement): ToastPlaces =>
	new Map(
		([...region.children] as HTMLElement[])
			.filter((toast) => !('leaving' in toast.dataset))
			.map((toast) => [toast, toast.getBoundingClientRect()]),
	);

/**
 * Glides the toasts that stay from where they were to their new place.
 *
 * @param region - the region
 * @param motion - how they move
 * @param places - where they were (`measureToasts`)
 */
export const glideToasts = (
	region: HTMLElement,
	motion: ToastMotion,
	places: ToastPlaces,
) => {
	if (motion.animation === 'none' || isStill(region)) return;

	for (const [toast, place] of places) {
		if (!toast.isConnected || 'leaving' in toast.dataset) continue;

		glides.get(toast)?.cancel();

		const move = middleOf(place) - middleOf(toast.getBoundingClientRect());

		if (Math.abs(move) < 1) continue;

		const glide = toast.animate?.(
			// added to the way in or the drag of the toast, which move it sideways
			{ composite: 'add', translate: [`0 ${move}px`, '0 0'] },
			{
				duration: motion.duration,
				easing: springEasing(
					overshootOf(motion.bounce / 2, Math.abs(move)),
				),
			},
		);

		if (glide) glides.set(toast, glide);
	}
};

/**
 * Leaves a toast where it was while it goes away, out of the flow of its region: the others take
 * its place at once.
 *
 * @param toast - the toast
 * @param region - its region
 * @param isAtBottom - whether the region is at the bottom, so it grows upwards
 * @param place - where it was
 */
export const holdPlace = (
	toast: HTMLElement,
	region: HTMLElement,
	isAtBottom: boolean,
	place = toast.getBoundingClientRect(),
) => {
	const around = region.getBoundingClientRect();

	Object.assign(toast.style, {
		insetInline: '0',
		position: 'absolute',
		...(isAtBottom
			? { bottom: `${around.bottom - place.bottom}px` }
			: { top: `${place.top - around.top}px` }),
	});
	// it is where they had it: its way out waits for none of them
	glides.get(toast)?.cancel();
	returns.get(toast)?.cancel();
};

/** What a pull to the side a toast does not leave by moves it: less and less. */
const resist = (way: number, width: number) =>
	width * 0.35 * (1 - 1 / (way / width + 1));

/**
 * Lets the pointer drag a toast to its side: past a third of its width, or with a flick, it goes
 * away; else it goes back to its place. A press on a control of the toast, or one that selects its
 * text (two or three clicks), drags nothing.
 *
 * @param toast - the toast
 * @param options - its motion, and what hears the drag
 *
 * @returns the function that stops listening
 */
export const dragToast = (
	toast: HTMLElement,
	{ getMotion, onDismiss, onDrag }: ToastDragOptions,
) => {
	const listening = new AbortController();
	const { signal } = listening;
	let pressed: Press | null = null;
	let isDragging = false;
	let offset = 0;
	let track: Array<{ at: number; x: number }> = [];

	const settle = () => {
		const from = offset;
		const { bounce, duration } = getMotion();

		offset = 0;
		toast.style.removeProperty('translate');
		toast.style.removeProperty('opacity');

		if (from === 0 || isStill(toast)) return;

		const back = toast.animate?.(
			{ translate: [`${from}px 0`, '0 0'] },
			{
				duration,
				easing: springEasing(overshootOf(bounce, Math.abs(from))),
			},
		);

		if (back) returns.set(toast, back);
	};

	/** The speed of the last moment, towards the side it leaves by. */
	const speedOf = (side: number) => {
		const now = performance.now();
		const first = track.find(({ at }) => now - at <= SPEED_WINDOW);
		const last = track.at(-1);

		return first && last && last.at > first.at
			? ((last.x - first.x) * side) / (last.at - first.at)
			: 0;
	};

	const end = (isDone: boolean) => {
		const press = pressed;

		pressed = null;

		if (!press || !isDragging) return;

		isDragging = false;
		delete toast.dataset.dragging;

		const way = offset * press.side;
		const speed = speedOf(press.side);
		const isFlick = speed > FLICK_SPEED && way > FLICK_MIN;

		if (isDone && (way > press.width * DRAG_PART || isFlick)) {
			// it leaves from where it was let go
			onDismiss({ speed });

			return;
		}

		settle();
		onDrag(false);
	};

	toast.addEventListener(
		'pointerdown',
		(event) => {
			if (
				event.button !== 0 ||
				event.isPrimary === false ||
				'leaving' in toast.dataset ||
				(event.target as Element).closest(
					'a, button, input, select, textarea',
				)
			)
				return;

			pressed = {
				id: event.pointerId,
				side: sideOf(toast),
				width: toast.offsetWidth || 1,
				x: event.clientX,
				y: event.clientY,
			};
			// a quick flick may be one single move: its speed is measured from the press
			track = [{ at: performance.now(), x: event.clientX }];
		},
		{ signal },
	);
	toast.addEventListener(
		'mousedown',
		(event) => {
			// two or three clicks select a word or the text, to copy it
			if (event.detail > 1) pressed = null;
		},
		{ signal },
	);
	toast.addEventListener(
		'selectstart',
		(event) => {
			if (pressed) event.preventDefault();
		},
		{ signal },
	);
	toast.addEventListener(
		'pointermove',
		(event) => {
			if (!pressed || event.pointerId !== pressed.id) return;

			// released where the toast could not hear it: before the drag captures the pointer
			if ((event.buttons & 1) === 0) {
				end(false);

				return;
			}

			const { side, width } = pressed;
			const x = event.clientX - pressed.x;
			const y = event.clientY - pressed.y;

			if (!isDragging) {
				if (Math.abs(x) < DRAG_START || Math.abs(x) < Math.abs(y))
					return;

				isDragging = true;
				toast.setPointerCapture?.(event.pointerId);
				returns.get(toast)?.cancel();
				delete toast.dataset.entering;
				toast.dataset.dragging = 'true';
				onDrag(true);
			}

			const way = x * side;

			offset = way >= 0 ? x : -side * resist(-way, width);
			toast.style.translate = `${offset}px 0`;
			toast.style.opacity = String(1 - between(way / width, 0, 1) * 0.6);
			track.push({ at: performance.now(), x: event.clientX });

			if (track.length > 12) track.shift();
		},
		{ signal },
	);
	toast.addEventListener('pointerup', () => end(true), { signal });
	toast.addEventListener('pointercancel', () => end(false), { signal });

	return () => listening.abort();
};

/** The press a drag starts from. */
interface Press {
	id: number;
	side: number;
	width: number;
	x: number;
	y: number;
}

/** The drag that took a toast away. */
export interface Flick {
	/** Its speed when it was let go, in px/ms. */
	speed: number;
}

/** Where each toast of a region was. */
export type ToastPlaces = Map<HTMLElement, DOMRect>;

export interface ToastDragOptions {
	/** How it goes back to its place. */
	getMotion: () => ToastMotion;
	/** It was dragged away. */
	onDismiss: (flick: Flick) => void;
	/** A drag that starts, and one that ends with the toast in its place. */
	onDrag: (isDragged: boolean) => void;
}
