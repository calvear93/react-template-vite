import {
	pagePath,
	placeTourCard,
	type TourAction,
	tourArrowAt,
	tourHole,
	tourLitArea,
	tourLitRadius,
	type TourStep,
} from './tour.model.ts';

/** How often a part is looked for, in milliseconds. */
const LOOK_EVERY = 60;
/** How long a page that no longer loads anything may still take to draw a part. */
const PATIENCE = 4000;
const PATIENCE_OPTIONAL = 700;
/** The longest wait, whatever the page says of itself. */
const LONGEST = 15_000;
/** How long the light and the card take to move to the next step. */
const GLIDE = 400;
/** A part taller than this share of the window is shown from its top. */
const TALL = 0.6;
/** How far an arrow scrolls the text of a card that does not fit, in pixels. */
const LINE = 40;

const CONTROLS =
	'a[href], button:not(:disabled), input, select, textarea, [tabindex]:not([tabindex="-1"])';
/** What goes to another page: a link of the app, or what opens a row. */
const LEADS = 'a[href]:not([target], [download]), tbody button';
/** What says that the page is still loading something. */
const LOADING = 'main [aria-busy="true"], main [data-loading]';

/** An action of the card that ends a tour. */
export interface TourEndingAction {
	label: string;
	variant?: 'ghost' | 'solid';
	/** Runs once the tour left the page. */
	onSelect?: () => void;
}

/** The card after the last step. */
export interface TourEnding {
	actions: readonly TourEndingAction[];
	text: string;
	title: string;
}

/** The note of a step: what to do, that it was done, or that its part is not there. */
export type TourNote = TourAction | 'done' | 'missing' | 'nothing';

/** What the card of a tour shows. */
export interface TourSnapshot {
	index: number;
	/** The step shown; nothing while the first one is looked for, and at the end. */
	step: TourStep | null;
	/** What the person is asked for; nothing when its part does not show. */
	action?: TourAction;
	/** The card after the last step is the one shown. */
	isEnding?: boolean;
	note?: TourNote;
}

/** The classes of the three elements of a tour. */
export interface TourClasses {
	card: string | undefined;
	ring: string | undefined;
	veil: string | undefined;
}

export interface TourEngineOptions {
	classes: TourClasses;
	steps: readonly TourStep[];
	/** The card after the last step; without it the tour just ends. */
	ending?: TourEnding;
	/** What «Do it for me» presses to go to another page. */
	leads?: string;
	/** What says that the page is still loading. */
	loading?: string;
	/** The step to start from. */
	start?: number;
	/** The address shown, as the routes of the steps are written. */
	current: () => string;
	go: (route: string) => unknown;
	/** Told once the tour is out of the page. */
	onClose?: () => void;
	/** Told once: after the last step, or when the person leaves. */
	onEnd?: (end: { completed: boolean; index: number }) => void;
	onStep?: (index: number) => void;
}

/** A tour under way: what its card reads and calls. */
export interface TourEngine {
	/** The card, where the view draws what the snapshot says. */
	card: HTMLElement;
	total: number;
	back: () => void;
	/** Presses the part of the step, for whoever would rather look. */
	doIt: () => void;
	/** The view drew a new step: the card is placed and takes the focus. */
	drawn: () => void;
	getSnapshot: () => TourSnapshot;
	next: () => void;
	/** Leaves the tour; settles once it is out of the page. */
	stop: () => Promise<void>;
	subscribe: (listener: () => void) => () => void;
}

/** Whether the person can see it; the panel of a closed menu has a size, and is hidden. */
const isVisible = (element: Element) => {
	const { height, width } = element.getBoundingClientRect();

	return (
		width > 0 &&
		height > 0 &&
		element.checkVisibility({ visibilityProperty: true })
	);
};

/** The parts of the page named so, in sight. */
const partsNamed = (name: string) =>
	[
		...document.querySelectorAll<HTMLElement>(
			`[data-tour~="${CSS.escape(name)}"]`,
		),
	].filter(isVisible);

/** The dialogs open, the one on top last. */
const openDialogs = () => [
	...document.querySelectorAll<HTMLDialogElement>('dialog[open]'),
];

/** Whether a dialog is on its way out: the page under it is still out of reach. */
const isAnyLeaving = () =>
	openDialogs().some(({ dataset }) => dataset.leaving !== undefined);

const viewportSize = () => ({
	height: window.innerHeight,
	width: window.innerWidth,
});

/** Marks an element as leaving and takes it out once its animation ends. */
const leave = async (element: HTMLElement) => {
	element.dataset.leaving = 'true';

	const animations = element
		.getAnimations()
		.filter((animation) =>
			Number.isFinite(animation.effect?.getComputedTiming().endTime),
		);

	await Promise.allSettled(animations.map(({ finished }) => finished));
	element.remove();
};

/** What is lit with the list the part opened under it (a combobox), so the card covers neither. */
const withPanel = (
	area: ReturnType<typeof tourLitArea>,
	target: HTMLElement,
) => {
	const field = target.querySelector('[aria-controls]') ?? target;
	const panel = document
		.getElementById(field.getAttribute('aria-controls') ?? '')
		?.closest('[popover]');

	if (!panel || !isVisible(panel)) return area;

	const box = panel.getBoundingClientRect();
	const top = Math.min(area.top, box.top);
	const left = Math.min(area.left, box.left);

	return {
		height: Math.max(area.top + area.height, box.bottom) - top,
		left,
		top,
		width: Math.max(area.left + area.width, box.right) - left,
	};
};

/**
 * Starts a guided tour: a veil with one part of the page lit at a time, and a card
 * beside it. A step either explains (what is lit cannot be pressed) or asks the
 * person to do it (`do`), and then goes on by itself.
 *
 * It works on what the page draws, not on what it holds when the tour starts: it
 * waits for a part that is still loading, follows one that moves, finds again one
 * that was drawn again, goes to another page, and lives inside the dialog a step
 * opened (a modal makes the rest of the page inert, a tour over it too). A part that
 * never shows leaves its step in the middle of the screen, or skips it (`optional`):
 * nobody is left behind a veil with no way out. Escape always leaves.
 *
 * It knows nothing of who draws the card: a view reads `getSnapshot()`, draws it in
 * `card` and says so with `drawn()`. The button that goes on carries
 * `data-tour-next`, and the text, which scrolls, `data-tour-words`. The veil and the card are
 * popovers, so they stand in the top layer.
 *
 * @param options - the steps, where the app is and how it goes to a page
 *
 * @returns the tour
 */
export const createTour = ({
	classes,
	current: address,
	ending,
	go,
	leads = LEADS,
	loading = LOADING,
	onClose,
	onEnd,
	onStep,
	start = 0,
	steps,
}: TourEngineOptions): TourEngine => {
	const cameFrom = document.activeElement;
	const veil = document.createElement('div');
	const ring = document.createElement('div');
	const card = document.createElement('div');

	const listeners = new Set<() => void>();
	/** The address each step was shown at: where going back finds it. */
	const places = new Map<number, string>();
	const held = new Set<HTMLElement>();

	let snapshot: TourSnapshot = { index: start, step: null };
	let target: HTMLElement | null = null;
	let shownAt = '';
	/** Each showing of a step makes the ones before it moot. */
	let turn = 0;
	let isOver = false;
	let isWaiting = true;
	let isToBeDrawn = false;
	let isTold = false;
	// its own Escape, which closes a dialog the tour is leaving
	let isClosingDialog = false;
	let frame = 0;
	let lastDrawn = '';
	let gliding: ReturnType<typeof setTimeout> | undefined;

	const emit = (next: TourSnapshot) => {
		snapshot = next;

		for (const listener of listeners) listener();
	};

	const next = () => void show(snapshot.index + 1);
	const back = () => void show(snapshot.index - 1, -1);

	// #region the page under it

	const release = () => {
		for (const part of held) part.inert = false;

		held.clear();
	};

	/** Leaves the page out of reach while a step explains. */
	const hold = () => {
		for (const part of veil.parentNode?.children ?? []) {
			if (part === veil || part === card) continue;
			if (!(part instanceof HTMLElement) || part.inert) continue;

			part.inert = true;
			held.add(part);
		}
	};

	/** Puts the veil and the card where they are reached: in a dialog, or in the page. */
	const host = (dialog?: HTMLElement | null) => {
		const place = dialog ?? document.body;

		if (veil.parentNode === place) return;

		for (const surface of [veil, card]) {
			place.append(surface);
			surface.showPopover?.();
		}
	};

	// #endregion

	// #region finding the part of a step

	/** Resolves with what `look` finds, or nothing once `patience` passed with nothing loading. */
	const waitFor = <Found>(
		look: () => Found,
		patience: number,
		mine: number,
	) =>
		new Promise<Found | null>((resolve) => {
			const began = performance.now();
			let quiet = began;

			const attempt = () => {
				if (mine !== turn) {
					resolve(null);

					return;
				}

				const found = look();
				const now = performance.now();

				if ([...document.querySelectorAll(loading)].some(isVisible))
					quiet = now;

				if (found || now - quiet > patience || now - began > LONGEST)
					resolve(found || null);
				else setTimeout(attempt, LOOK_EVERY);
			};

			attempt();
		});

	/** Asks a dialog to close, as the person would: one with changes may ask first. */
	const askToClose = (dialog: HTMLElement) => {
		isClosingDialog = true;
		dialog.dispatchEvent(
			new KeyboardEvent('keydown', {
				bubbles: true,
				cancelable: true,
				key: 'Escape',
			}),
		);
		isClosingDialog = false;
	};

	/** Leaves the dialogs open, one by one. */
	const leaveDialogs = async (mine: number) => {
		const asked = new Set<HTMLElement>();

		if (openDialogs().length === 0) return;

		await waitFor(
			() => {
				const top = openDialogs().at(-1);

				if (top && !asked.has(top)) {
					asked.add(top);
					release();
					askToClose(top);
				}

				return !top;
			},
			PATIENCE,
			mine,
		);
	};

	/** The part of a step: in the dialog on top, or in the page once those over it are closed. */
	const find = (name: string, patience: number, mine: number) => {
		const asked = new Set<HTMLElement>();

		return waitFor(
			() => {
				if (isAnyLeaving()) return;

				const top = openDialogs().at(-1);
				const parts = partsNamed(name);
				const found = parts.find((part) => !top || top.contains(part));

				if (!found && top && parts.length > 0 && !asked.has(top)) {
					asked.add(top);
					askToClose(top);
				}

				return found;
			},
			patience,
			mine,
		);
	};

	// #endregion

	// #region steps

	/** Nothing is pressed between two steps. */
	const wait = () => {
		isWaiting = true;
		card.dataset.waiting = 'true';
		veil.dataset.waiting = 'true';
		veil.style.clipPath = '';
	};

	/** Goes to the page of a step, out of the dialogs open, unless it is the one shown. */
	const goTo = async (place: string | undefined, mine: number) => {
		if (!place || pagePath(place) === pagePath(address())) return;

		await leaveDialogs(mine);

		if (mine === turn) await go(place);
	};

	/** The part of a step, looked for as long as it is worth; nothing for one of no part. */
	const partOf = async (
		{ target: name }: TourStep,
		isPatient: boolean,
		mine: number,
	) => {
		const patience = isPatient ? PATIENCE : PATIENCE_OPTIONAL;

		if (name) return find(name, patience, mine);

		// over what is left once the dialog that closes is gone
		await waitFor(() => !isAnyLeaving(), patience, mine);

		return null;
	};

	/** Draws a step whose part was found, or said to be missing. */
	const present = (
		step: TourStep,
		index: number,
		found: HTMLElement | null,
	) => {
		target = found;
		shownAt = address();
		places.set(index, shownAt);
		host(target?.closest('dialog') ?? openDialogs().at(-1));
		isToBeDrawn = true;
		emit({
			action: target ? step.do : undefined,
			index,
			note: step.target && !target ? 'missing' : step.do,
			step,
		});
		onStep?.(index);
	};

	/** Shows a step; `direction` says where to go on when it has nothing to show. */
	async function show(index: number, direction: -1 | 1 = 1): Promise<void> {
		if (isOver) return;

		const mine = ++turn;

		wait();

		if (index >= steps.length) {
			await finish(mine);

			return;
		}

		const step = steps[index];
		const isPatient = !step.optional && direction > 0;

		await goTo(direction < 0 ? places.get(index) : step.route, mine);

		const found = await partOf(step, isPatient, mine);

		if (mine !== turn) return;

		if (step.target && !found && !isPatient) {
			// back over what is gone (a dialog that closed), or over what this person does not have
			await (index + direction < 0
				? show(0)
				: show(index + direction, direction));

			return;
		}

		present(step, index, found ?? null);
	}

	const tellEnd = (completed: boolean) => {
		if (isTold) return;

		isTold = true;
		onEnd?.({
			completed,
			index: Math.min(snapshot.index, steps.length - 1),
		});
	};

	/** The end of the last step: what comes after, or nothing. */
	async function finish(mine: number) {
		await leaveDialogs(mine);

		if (mine !== turn) return;

		tellEnd(true);

		if (!ending) {
			await stop();

			return;
		}

		target = null;
		shownAt = address();
		host(openDialogs().at(-1));
		card.dataset.ending = 'true';
		isToBeDrawn = true;
		emit({ index: steps.length, isEnding: true, step: null });
	}

	/** The next change of place is seen moving; what follows it (a scroll) is not. */
	const glide = () => {
		isWaiting = false;
		delete card.dataset.waiting;
		delete veil.dataset.waiting;
		clearTimeout(gliding);

		if (lastDrawn) {
			veil.dataset.moving = 'true';
			card.dataset.moving = 'true';
			gliding = setTimeout(() => {
				delete veil.dataset.moving;
				delete card.dataset.moving;
			}, GLIDE);
		}

		lastDrawn = '';
		draw();
	};

	const drawn = () => {
		if (!isToBeDrawn || isOver) return;

		isToBeDrawn = false;
		scrollWords(() => 0);
		veil.dataset.open = String(Boolean(snapshot.action));
		release();

		if (!snapshot.action) hold();

		if (target) {
			const isTall =
				target.getBoundingClientRect().height >
				window.innerHeight * TALL;

			target.scrollIntoView({
				behavior: 'instant',
				block: isTall ? 'start' : 'center',
			});
		}

		glide();

		const control =
			snapshot.action &&
			target &&
			(target.matches(CONTROLS)
				? target
				: target.querySelector<HTMLElement>(CONTROLS));

		(control ?? card.querySelector<HTMLElement>('[data-tour-next]'))?.focus(
			{ preventScroll: true },
		);
	};

	const doIt = () => {
		if (!target) return;

		const control = target.matches('a, button')
			? target
			: target.querySelector<HTMLElement>(
					snapshot.action === 'navigate' ? leads : 'a, button',
				);

		if (control) control.click();
		else emit({ ...snapshot, note: 'nothing' });
	};

	/** Writes the place of the light and of the card, when something changed it. */
	function draw() {
		const viewport = viewportSize();
		const area =
			target && tourLitArea(target.getBoundingClientRect(), viewport);
		const around = target && area && withPanel(area, target);
		const size = { height: card.offsetHeight, width: card.offsetWidth };
		const key = JSON.stringify([area, around, size, viewport]);

		if (key === lastDrawn) return;

		lastDrawn = key;
		veil.dataset.lit = String(Boolean(area));

		const lit = area ?? {
			height: 0,
			left: viewport.width / 2,
			top: viewport.height / 2,
			width: 0,
		};
		const radius = target
			? tourLitRadius(getComputedStyle(target).borderTopLeftRadius, lit)
			: 0;
		const place = placeTourCard(
			around,
			size,
			viewport,
			snapshot.step?.side,
		);

		ring.style.height = `${lit.height}px`;
		ring.style.left = `${lit.left}px`;
		ring.style.top = `${lit.top}px`;
		ring.style.width = `${lit.width}px`;
		ring.style.borderRadius = `${radius}px`;
		veil.style.clipPath =
			veil.dataset.open === 'true' ? tourHole(lit, radius, viewport) : '';
		card.style.left = `${place.left}px`;
		card.style.top = `${place.top}px`;
		card.dataset.side = place.side;

		if (area)
			card.style.setProperty(
				'--ui-tour-arrow',
				`${tourArrowAt(area, place, size)}px`,
			);
	}

	/** Follows the part at each frame; one that is gone is looked for again. */
	const follow = () => {
		frame = requestAnimationFrame(follow);

		if (isWaiting) return;

		const now = address();

		if (pagePath(now) !== pagePath(shownAt)) {
			if (snapshot.action === 'navigate') {
				wait();
				next();

				return;
			}
		} else if (!snapshot.isEnding) places.set(snapshot.index, now);

		const isGone =
			!veil.isConnected ||
			(target && !(target.isConnected && isVisible(target)));

		if (!isGone) draw();
		else if (snapshot.isEnding) void stop();
		else void show(snapshot.index);
	};

	// #endregion

	// #region what the person does

	/** While a step explains, Tab goes around the card. */
	const keepTab = (event: KeyboardEvent) => {
		if (veil.dataset.open === 'true') return;

		const stops = [...card.querySelectorAll('button')];
		const [from, to] = event.shiftKey
			? [stops[0], stops.at(-1)]
			: [stops.at(-1), stops[0]];

		if (document.activeElement !== from) return;

		event.preventDefault();
		to?.focus();
	};

	/** Moves the text of the card, which scrolls when the window is too low for it. */
	function scrollWords(to: (from: number) => number) {
		const words = card.querySelector('[data-tour-words]');

		if (words) words.scrollTop = to(words.scrollTop);
	}

	const handleCardKey = (event: KeyboardEvent) => {
		if (event.key === 'Tab') keepTab(event);

		// the text is no stop of the Tab: in a low window, this is how a keyboard reads it all
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			scrollWords((from) =>
				event.key === 'ArrowDown' ? from + LINE : from - LINE,
			);
		}

		if (isWaiting || snapshot.isEnding) return;

		const isPressed =
			snapshot.action === 'click' || snapshot.action === 'navigate';

		if (event.key === 'ArrowLeft' && snapshot.index > 0) back();
		else if (event.key === 'ArrowRight' && !isPressed) next();
	};

	const isAsked = (action: TourAction, event: Event) =>
		!isWaiting &&
		snapshot.action === action &&
		event.target instanceof Node &&
		Boolean(target?.contains(event.target));

	const handleEscape = (event: KeyboardEvent) => {
		if (event.key !== 'Escape' || isClosingDialog) return;

		event.preventDefault();
		event.stopImmediatePropagation();
		void stop();
	};

	const handleClick = (event: Event) => {
		if (!isAsked('click', event)) return;

		isWaiting = true;
		// once the press did what it does
		setTimeout(next);
	};

	const handleInput = (event: Event) => {
		if (isAsked('type', event)) emit({ ...snapshot, note: 'done' });
	};

	/** The focus stays in the card and in what is lit, while something is asked for. */
	const handleFocus = ({ target: focused }: FocusEvent) => {
		if (isWaiting || veil.dataset.open !== 'true') return;
		if (!(focused instanceof Element)) return;

		const top = openDialogs().at(-1);
		const isAllowed =
			card.contains(focused) ||
			target?.contains(focused) ||
			focused.closest('[popover]') !== null ||
			// a dialog that opened is where the next step goes
			(top !== veil.parentNode && top?.contains(focused));

		if (!isAllowed)
			card.querySelector<HTMLElement>('[data-tour-next]')?.focus();
	};

	/** A list opened from the part is over the card in the top layer: the card goes up again. */
	const handleToggle = (event: Event) => {
		const opened = event.target;

		if (!(opened instanceof Element)) return;
		if ((event as ToggleEvent).newState !== 'open') return;
		if (opened === veil || opened === card) return;
		if (opened.closest('[role="tooltip"]')) return;
		if (veil.dataset.open !== 'true') return;
		if (card.contains(document.activeElement)) return;

		card.hidePopover();
		card.showPopover();
	};

	const listening = new AbortController();

	// #endregion

	const takeOut = async () => {
		isOver = true;
		turn += 1;
		cancelAnimationFrame(frame);
		clearTimeout(gliding);
		listening.abort();
		release();
		tellEnd(false);
		await Promise.all([leave(veil), leave(card)]);

		const { activeElement } = document;

		if (activeElement && activeElement !== document.body) return;

		const returnsTo =
			cameFrom instanceof HTMLElement &&
			cameFrom.isConnected &&
			cameFrom !== document.body
				? cameFrom
				: document.querySelector('main');

		returnsTo?.focus({ preventScroll: true });
	};

	/** Leaves the tour. */
	async function stop() {
		if (isOver) return;

		await takeOut();
		onClose?.();
	}

	veil.className = classes.veil ?? '';
	veil.popover = 'manual';
	veil.setAttribute('aria-hidden', 'true');
	// a press on it takes the focus from nobody
	veil.addEventListener('mousedown', (event) => event.preventDefault());
	ring.className = classes.ring ?? '';
	veil.append(ring);
	card.className = classes.card ?? '';
	card.popover = 'manual';
	card.setAttribute('role', 'dialog');
	card.tabIndex = -1;
	card.dataset.tourCard = '';
	card.addEventListener('keydown', handleCardKey);

	const { signal } = listening;
	const early = { capture: true, signal };

	window.addEventListener('keydown', handleEscape, early);
	document.addEventListener('click', handleClick, early);
	document.addEventListener('input', handleInput, early);
	document.addEventListener('focusin', handleFocus, early);
	document.addEventListener('toggle', handleToggle, early);

	// already there while the first part is looked for: the page is not to be pressed meanwhile
	host(openDialogs().at(-1));
	frame = requestAnimationFrame(follow);
	void show(start);

	return {
		back,
		card,
		doIt,
		drawn,
		next,
		stop,
		total: steps.length,
		getSnapshot: () => snapshot,
		subscribe: (listener) => {
			listeners.add(listener);

			return () => {
				listeners.delete(listener);
			};
		},
	};
};
