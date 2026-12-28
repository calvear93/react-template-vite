import { fold } from '../../internal/fold.ts';
import { hasWords, searchWords } from '../../internal/search.ts';

/** What a step asks the person to do: press it, go to another page with it, or write in it. */
export type TourAction = 'click' | 'navigate' | 'type';

/** Where the card of a step goes, beside what it lights. */
export type TourSide = 'bottom' | 'left' | 'right' | 'top';

/** A step of a tour. */
export interface TourStep {
	/** One or two sentences: `**strong**` and `[[Ctrl+K]]` (keys) are drawn, the rest is text. */
	text: string;
	title: string;
	/**
	 * What the person does to go on; without it the step explains, and what it lights
	 * cannot be pressed. Never something that saves.
	 */
	do?: TourAction;
	/** An icon of the kit (`IconName`); a text, as the steps may come from a JSON file. */
	icon?: string;
	/** Skipped when its part does not show, instead of saying so. */
	optional?: boolean;
	/** Only for whoever has it. */
	permission?: string;
	/** The page it is in, gone to when it is not the one shown. */
	route?: string;
	/** Where the card goes when it fits there. */
	side?: TourSide;
	/** The part it lights: the `data-tour` of an element. Without it the card is in the middle. */
	target?: string;
}

/** A tutorial: a tour with a name, one of those a person picks from. */
export interface Tutorial {
	/** Its name in the progress of each person: a new one forgets it. */
	id: string;
	steps: readonly TourStep[];
	/** What the person will know how to do. */
	title: string;
	description?: string;
	icon?: string;
	/** Only for whoever has it. */
	permission?: string;
}

/** A box of the window, in pixels. */
export interface TourArea {
	height: number;
	left: number;
	top: number;
	width: number;
}

export type TourSize = Pick<TourArea, 'height' | 'width'>;

/** The room between the lit part and the card, and between the card and the window. */
const GAP = 14;
const MARGIN = 12;
/** The room lit around a part. */
const PADDING = 6;
/** The smallest corner of the light. */
const CORNER = 12;
/** A window this narrow has the card at one of its ends, never beside the part. */
const NARROW = 640;

const MARKS = /\*\*(?<strong>[^*]+)\*\*|\[\[(?<keys>[^[\]]+)\]\]/gu;

/** A piece of the text of a step: plain, strong, or the keys of a shortcut. */
export type TourTextPart =
	| { keys: readonly string[]; kind: 'keys' }
	| { kind: 'strong' | 'text'; text: string };

/**
 * The text of a step in pieces: `**strong**`, `[[Ctrl+K]]` as keys (`[[mod+K]]`: the
 * key of shortcuts of the system). Anything else is text, never HTML.
 *
 * @param text - the text of a step
 *
 * @returns its pieces, in order
 */
export const tourTextParts = (text: string): TourTextPart[] => {
	const parts: TourTextPart[] = [];
	let end = 0;

	for (const { 0: mark, groups, index } of text.matchAll(MARKS)) {
		if (index > end)
			parts.push({ kind: 'text', text: text.slice(end, index) });

		parts.push(
			groups?.strong
				? { kind: 'strong', text: groups.strong }
				: { keys: groups?.keys?.split('+') ?? [], kind: 'keys' },
		);
		end = index + mark.length;
	}

	if (end < text.length) parts.push({ kind: 'text', text: text.slice(end) });

	return parts;
};

/** The sides a card may take, to know one that does not exist. */
const SIDES: ReadonlySet<TourSide> = new Set([
	'bottom',
	'left',
	'right',
	'top',
]);

const between = (value: number, length: number, limit: number) =>
	Math.max(MARGIN, Math.min(value, limit - length - MARGIN));

/**
 * Where a card goes beside what is lit: on the preferred side when it fits, else on
 * the first one that does. With room on none, or in a narrow window, at the end of the
 * window away from it; with nothing lit, in the middle.
 *
 * @param area - what is lit, or nothing
 * @param size - the card
 * @param viewport - the window
 * @param preferred - the side the step asks for
 *
 * @returns its place, and the side it took (`none` away from what is lit)
 */
export const placeTourCard = (
	area: TourArea | null,
	size: TourSize,
	viewport: TourSize,
	preferred?: TourSide,
): { left: number; side: TourSide | 'none'; top: number } => {
	const middle = between(
		(viewport.width - size.width) / 2,
		size.width,
		viewport.width,
	);

	if (!area)
		return {
			left: middle,
			side: 'none',
			top: between(
				(viewport.height - size.height) / 2,
				size.height,
				viewport.height,
			),
		};

	const right = area.left + area.width;
	const bottom = area.top + area.height;
	const left = between(
		area.left + area.width / 2 - size.width / 2,
		size.width,
		viewport.width,
	);
	const top = between(
		area.top + area.height / 2 - size.height / 2,
		size.height,
		viewport.height,
	);
	const taken = GAP + MARGIN;
	const sides = {
		bottom: {
			fits: viewport.height - bottom - taken >= size.height,
			place: { left, top: bottom + GAP },
		},
		left: {
			fits: area.left - taken >= size.width,
			place: { left: area.left - GAP - size.width, top },
		},
		right: {
			fits: viewport.width - right - taken >= size.width,
			place: { left: right + GAP, top },
		},
		top: {
			fits: area.top - taken >= size.height,
			place: { left, top: area.top - GAP - size.height },
		},
	};
	const order: TourSide[] =
		viewport.width < NARROW ? [] : ['bottom', 'right', 'left', 'top'];

	// a step may come from a JSON file, with a side that does not exist
	if (preferred && SIDES.has(preferred) && order.length > 0)
		order.unshift(preferred);

	const side = order.find((one) => sides[one].fits);

	if (side) return { ...sides[side].place, side };

	const isLow = area.top + area.height / 2 > viewport.height / 2;

	return {
		left: middle,
		side: 'none',
		top: isLow
			? MARGIN
			: Math.max(MARGIN, viewport.height - size.height - MARGIN),
	};
};

/**
 * Where the arrow of a card points, from its start: at the middle of what is lit,
 * within the card.
 *
 * @param lit - what is lit
 * @param place - where the card went
 * @param size - the card
 *
 * @returns the distance in pixels
 */
export const tourArrowAt = (
	lit: TourArea,
	place: ReturnType<typeof placeTourCard>,
	size: TourSize,
) => {
	const isAcross = place.side === 'bottom' || place.side === 'top';
	const [center, start, length] = isAcross
		? [lit.left + lit.width / 2, place.left, size.width]
		: [lit.top + lit.height / 2, place.top, size.height];

	return Math.max(20, Math.min(center - start, length - 20));
};

/**
 * What is lit of a part: its box with some room around, within the window.
 *
 * @param box - the box of the part
 * @param viewport - the window
 *
 * @returns the area
 */
export const tourLitArea = (box: DOMRect, viewport: TourSize): TourArea => {
	const top = Math.max(0, box.top - PADDING);
	const left = Math.max(0, box.left - PADDING);

	return {
		left,
		top,
		height: Math.max(
			0,
			Math.min(viewport.height, box.bottom + PADDING) - top,
		),
		width: Math.max(
			0,
			Math.min(viewport.width, box.right + PADDING) - left,
		),
	};
};

/**
 * The corner of the light: that of the part, a little wider, within what is lit.
 *
 * @param own - the corner of the part, as its style says it
 * @param lit - what is lit
 *
 * @returns the radius in pixels
 */
export const tourLitRadius = (own: string, lit: TourArea) => {
	const half = Math.min(lit.width, lit.height) / 2;

	if (own.includes('%')) return half;

	return Math.min(
		half,
		Math.max(CORNER, (Number.parseFloat(own) || 0) + PADDING),
	);
};

/**
 * The veil with a hole where it is lit, as a `clip-path`: what is outside of the hole
 * takes the press, what is inside lets it through to the page.
 *
 * @param lit - what is lit
 * @param radius - its corner
 * @param viewport - the window
 *
 * @returns the value of `clip-path`
 */
export const tourHole = (lit: TourArea, radius: number, viewport: TourSize) => {
	const corner = (x: number, y: number) =>
		`a${radius} ${radius} 0 0 1 ${x} ${y}`;
	const across = lit.width - 2 * radius;
	const down = lit.height - 2 * radius;
	const hole = [
		`M${lit.left + radius} ${lit.top}h${across}`,
		corner(radius, radius),
		`v${down}`,
		corner(-radius, radius),
		`h${-across}`,
		corner(-radius, -radius),
		`v${-down}`,
		`${corner(radius, -radius)}Z`,
	].join('');

	return `path(evenodd, "M0 0H${viewport.width}V${viewport.height}H0Z ${hole}")`;
};

/**
 * The path of an address, without its query: what tells a page from another.
 *
 * @param address - `/path?query` or `#/path?query`
 *
 * @returns the path
 */
export const pagePath = (address: string) => {
	const path = address.replace(/^#/u, '').split('?', 1)[0];

	return path.length > 1 ? path.replace(/\/$/u, '') : '/';
};

/**
 * The tutorials a person may follow, each with the steps that concern them.
 *
 * @param tutorials - all of them
 * @param can - whether the person has a permission
 *
 * @returns those with something to show
 */
export const tutorialsFor = (
	tutorials: readonly Tutorial[],
	can: (permission: string) => boolean,
): Tutorial[] => {
	const isAllowed = ({ permission }: { permission?: string }) =>
		!permission || can(permission);

	return tutorials
		.filter(isAllowed)
		.map((tutorial) => ({
			...tutorial,
			steps: tutorial.steps.filter(isAllowed),
		}))
		.filter(({ steps }) => steps.length > 0);
};

/**
 * The tutorials that have every word of a search in their title or their description,
 * in any order, accents and case aside.
 *
 * @param tutorials - all of them
 * @param query - what was typed; nothing keeps them all
 *
 * @returns those it finds, in their order
 */
export const searchTutorials = (
	tutorials: readonly Tutorial[],
	query: string,
): Tutorial[] => {
	const words = searchWords(query);

	return tutorials.filter(({ description = '', title }) =>
		hasWords(fold(`${title} ${description}`), words),
	);
};

/**
 * Where a tutorial left halfway goes on: the last step before it that says its own
 * page, as the ones after may be in what that page had open.
 *
 * @param steps - the steps
 * @param index - the one it was left at
 *
 * @returns the step to start from
 */
export const resumeAt = (steps: readonly TourStep[], index: number) => {
	for (let at = Math.min(index, steps.length - 1); at > 0; at -= 1)
		if (steps[at].route) return at;

	return 0;
};

/** What the application has, to check its tutorials against. */
export interface TutorialsFacts {
	/** The names of the icons of the kit. */
	icons: readonly string[];
	/** Whether the application has a page at this path. */
	hasPage: (path: string) => boolean;
	/** Whether the application names a part so (`data-tour`). */
	hasPart: (target: string) => boolean;
}

const stepProblems = (
	step: TourStep,
	{ hasPage, hasPart, icons }: TutorialsFacts,
) =>
	[
		step.icon && !icons.includes(step.icon) && `no icon ${step.icon}`,
		step.route && !hasPage(pagePath(step.route)) && `no page ${step.route}`,
		step.target && !hasPart(step.target) && `no part ${step.target}`,
		step.side && !SIDES.has(step.side) && `no side ${step.side}`,
		step.do && !step.target && 'do without a target',
		step.optional && !step.target && 'optional without a target',
	].filter((problem) => typeof problem === 'string' && problem !== '');

/**
 * What is wrong in the tutorials of an application: a part, a page or an icon that is
 * not there, an id twice, a first step that does not say its page. For a spec, so a
 * tutorial that no longer fits the application fails there and not in front of
 * somebody.
 *
 * @example
 * ```ts
 * expect(tutorialProblems(tutorials, { hasPage, hasPart, icons: ICON_NAMES })).toStrictEqual([]);
 * ```
 *
 * @param tutorials - the tutorials
 * @param facts - what the application has
 *
 * @returns the problems, each with where it is; none when they are right
 */
export const tutorialProblems = (
	tutorials: readonly Tutorial[],
	facts: TutorialsFacts,
) => {
	const ids = new Set<string>();

	return tutorials.flatMap(({ id, icon, steps }) => {
		const problems: string[] = [];

		if (ids.has(id)) problems.push(`${id}: the id is repeated`);
		if (icon && !facts.icons.includes(icon))
			problems.push(`${id}: no icon ${icon}`);
		if (!steps[0]?.route)
			problems.push(`${id}: its first step has no route`);

		ids.add(id);

		return [
			...problems,
			...steps.flatMap((step, index) =>
				stepProblems(step, facts).map(
					(problem) => `${id}[${index}]: ${problem}`,
				),
			),
		];
	});
};
