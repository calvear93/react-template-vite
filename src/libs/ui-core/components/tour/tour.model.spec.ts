import { describe, expect, test } from 'vitest';
import {
	pagePath,
	placeTourCard,
	resumeAt,
	tourArrowAt,
	tourHole,
	tourLitArea,
	tourLitRadius,
	type TourSide,
	type TourStep,
	tourTextParts,
	type Tutorial,
	tutorialProblems,
	tutorialsFor,
} from './tour.model.ts';

const SIZE = { height: 200, width: 360 };
const WIDE = { height: 800, width: 1200 };
const PHONE = { height: 700, width: 390 };

const area = (left: number, top: number, width = 100, height = 40) => ({
	height,
	left,
	top,
	width,
});

const step = (title: string, more: Partial<TourStep> = {}): TourStep => ({
	text: 'x',
	title,
	...more,
});

const TUTORIALS: readonly Tutorial[] = [
	{
		id: 'one',
		title: 'Uno',
		steps: [
			step('A', { route: '/' }),
			step('B', { route: '/' }),
			step('C', { permission: 'admin' }),
		],
	},
	{ id: 'two', steps: [step('D', { permission: 'admin' })], title: 'Dos' },
	{ id: 'three', permission: 'admin', steps: [step('E')], title: 'Tres' },
];

describe(tourTextParts, () => {
	test('draws what is strong and the keys, and nothing else of the text', () => {
		expect(
			tourTextParts('Use **esto** o [[Alt+1]], <b>no</b> * esto'),
		).toStrictEqual([
			{ kind: 'text', text: 'Use ' },
			{ kind: 'strong', text: 'esto' },
			{ kind: 'text', text: ' o ' },
			{ keys: ['Alt', '1'], kind: 'keys' },
			{ kind: 'text', text: ', <b>no</b> * esto' },
		]);
	});

	test('leaves a text without marks whole, and an empty one with nothing', () => {
		expect(tourTextParts('Nada')).toStrictEqual([
			{ kind: 'text', text: 'Nada' },
		]);
		expect(tourTextParts('')).toStrictEqual([]);
	});
});

describe(placeTourCard, () => {
	test('goes under the part, or beside it, or over it, wherever it fits', () => {
		expect(placeTourCard(area(500, 100), SIZE, WIDE)).toStrictEqual({
			left: 370,
			side: 'bottom',
			top: 154,
		});
		expect(placeTourCard(area(20, 700), SIZE, WIDE).side).toBe('right');
		expect(placeTourCard(area(1050, 700), SIZE, WIDE).side).toBe('left');
		expect(placeTourCard(area(300, 700, 600), SIZE, WIDE).side).toBe('top');
		// with room at both of its sides
		expect(placeTourCard(area(550, 700), SIZE, WIDE).side).toBe('right');
	});

	test('goes where the step asks for when it fits there', () => {
		expect(placeTourCard(area(20, 100), SIZE, WIDE, 'right').side).toBe(
			'right',
		);
		expect(placeTourCard(area(20, 100), SIZE, WIDE, 'left').side).toBe(
			'bottom',
		);
	});

	test('takes a side that does not exist as none', () => {
		// a tutorial may come from a JSON file, or from a web without types
		const typo = 'botom' as TourSide;

		expect(placeTourCard(area(20, 100), SIZE, WIDE, typo).side).toBe(
			'bottom',
		);
	});

	test('stays in the window', () => {
		expect(placeTourCard(area(0, 100), SIZE, WIDE).left).toBe(12);
		expect(placeTourCard(area(1190, 100, 10), SIZE, WIDE).left).toBe(828);
	});

	test('goes to the end away from the part when nothing else fits', () => {
		expect(placeTourCard(area(0, 60, 390), SIZE, PHONE).top).toBe(488);
		expect(placeTourCard(area(0, 600, 390), SIZE, PHONE).top).toBe(12);
		expect(placeTourCard(area(0, 0, 1200, 800), SIZE, WIDE).side).toBe(
			'none',
		);
	});

	test('is in the middle without a part', () => {
		expect(placeTourCard(null, SIZE, WIDE)).toStrictEqual({
			left: 420,
			side: 'none',
			top: 300,
		});
	});
});

describe('the light', () => {
	test('is the box of the part with some room, within the window', () => {
		expect(tourLitArea(new DOMRect(100, 100, 50, 20), WIDE)).toStrictEqual(
			area(94, 94, 62, 32),
		);
		expect(tourLitArea(new DOMRect(-10, 0, 1300, 900), WIDE)).toStrictEqual(
			area(0, 0, 1200, 800),
		);
	});

	test('has the corner of the part, never wider than half of it', () => {
		expect(tourLitRadius('20px', area(0, 0, 100, 100))).toBe(26);
		expect(tourLitRadius('', area(0, 0, 100, 100))).toBe(12);
		expect(tourLitRadius('50%', area(0, 0, 40, 40))).toBe(20);
		expect(tourLitRadius('40px', area(0, 0, 40, 40))).toBe(20);
	});

	test('is a hole of the veil', () => {
		expect(tourHole(area(10, 20, 100, 40), 8, WIDE)).toBe(
			'path(evenodd, "M0 0H1200V800H0Z M18 20h84a8 8 0 0 1 8 8v24a8 8 0 0 1 -8 8h-84a8 8 0 0 1 -8 -8v-24a8 8 0 0 1 8 -8Z")',
		);
	});

	test('is pointed at by the arrow, which stays in the card', () => {
		const lit = area(500, 100);

		expect(
			tourArrowAt(lit, { left: 370, side: 'bottom', top: 154 }, SIZE),
		).toBe(180);
		expect(
			tourArrowAt(lit, { left: 12, side: 'bottom', top: 154 }, SIZE),
		).toBe(340);
		expect(
			tourArrowAt(lit, { left: 620, side: 'right', top: 115 }, SIZE),
		).toBe(20);
	});
});

describe(pagePath, () => {
	test('is the path of an address, with a # or without it', () => {
		expect(pagePath('/orders?q=a')).toBe('/orders');
		expect(pagePath('#/orders/')).toBe('/orders');
		expect(pagePath('#/')).toBe('/');
		expect(pagePath('')).toBe('/');
	});
});

describe(tutorialsFor, () => {
	test('are the ones of the person, with their steps', () => {
		expect(
			tutorialsFor(TUTORIALS, () => false).map(({ id, steps }) => [
				id,
				steps.length,
			]),
		).toStrictEqual([['one', 2]]);
		expect(
			tutorialsFor(TUTORIALS, (one) => one === 'admin').map(
				({ steps }) => steps.length,
			),
		).toStrictEqual([3, 1, 1]);
	});
});

describe(resumeAt, () => {
	test('goes on from the last step that says its page', () => {
		const steps = [step('a'), step('b', { route: '/b' }), step('c')];

		expect(resumeAt(steps, 2)).toBe(1);
		expect(resumeAt(steps, 9)).toBe(1);
		expect(resumeAt(steps, 0)).toBe(0);
	});
});

describe(tutorialProblems, () => {
	const facts = {
		icons: ['home'],
		hasPage: (path: string) => path === '/',
		hasPart: (name: string) => name === 'menu',
	};

	test('finds none in tutorials that fit the application', () => {
		expect(
			tutorialProblems(
				[
					{
						id: 'one',
						icon: 'home',
						title: 'Uno',
						steps: [
							step('A', {
								do: 'click',
								icon: 'home',
								route: '/?q=a',
								target: 'menu',
							}),
						],
					},
				],
				facts,
			),
		).toStrictEqual([]);
	});

	test('says each thing that is not there, and where', () => {
		expect(
			tutorialProblems(
				[
					{ id: 'one', icon: 'nope', steps: [step('A')], title: '1' },
					{
						id: 'one',
						title: '2',
						steps: [
							step('A', { icon: 'nope', route: '/gone' }),
							step('B', { target: 'gone' }),
							step('C', { do: 'click', optional: true }),
							step('D', { side: 'botom' as TourSide }),
						],
					},
				],
				facts,
			),
		).toStrictEqual([
			'one: no icon nope',
			'one: its first step has no route',
			'one: the id is repeated',
			'one[0]: no icon nope',
			'one[0]: no page /gone',
			'one[1]: no part gone',
			'one[2]: do without a target',
			'one[2]: optional without a target',
			'one[3]: no side botom',
		]);
	});
});
