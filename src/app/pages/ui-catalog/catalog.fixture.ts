/** Demo data of the UI catalog: nothing here comes from an API. */

import { type TreeNode } from '#libs/ui-core';

export interface DemoReport {
	id: number;
	date: string;
	days: number;
	folio: string;
	state: 'closed' | 'open' | 'review';
	worker: string;
}

export const DEMO_WORKERS = [
	'Anna Schmidt',
	'John Carter',
	'Mary Jane Wilson',
	'Peter Novak',
	'Camille Laurent',
	'Luis Costa',
	'Sofia Rossi',
];

/** The states of a report, in the order a report goes through them. */
export const DEMO_STATES = ['open', 'review', 'closed'] as const;

/** 57 reports, the same on every load. */
export const DEMO_REPORTS: readonly DemoReport[] = Array.from(
	{ length: 57 },
	(_, index) => ({
		id: index + 1,
		date: `2026-${String(1 + (index % 11)).padStart(2, '0')}-${String(1 + ((index * 7) % 28)).padStart(2, '0')}`,
		days: (index * 13) % 46,
		folio: `INC-2026-${String(1482 - index).padStart(6, '0')}`,
		state: DEMO_STATES[index % DEMO_STATES.length],
		worker: DEMO_WORKERS[index % DEMO_WORKERS.length],
	}),
);

export const REPORT_STATES = {
	closed: { label: 'Closed', tone: 'neutral' },
	open: { label: 'Open', tone: 'success' },
	review: { label: 'In review', tone: 'warning' },
} as const;

export interface DemoCity {
	code: string;
	name: string;
}

/** Cities of three regions: a code starts with the one of its region. */
export const DEMO_CITIES: readonly DemoCity[] = [
	{ code: 'AM-NYC', name: 'New York' },
	{ code: 'AM-SFO', name: 'San Francisco' },
	{ code: 'AM-SAN', name: 'San Diego' },
	{ code: 'AM-SAT', name: 'San Antonio' },
	{ code: 'AM-SAO', name: 'São Paulo' },
	{ code: 'AM-YTO', name: 'Toronto' },
	{ code: 'AM-MEX', name: 'Mexico City' },
	{ code: 'EU-LON', name: 'London' },
	{ code: 'EU-PAR', name: 'Paris' },
	{ code: 'EU-ZRH', name: 'Zürich' },
	{ code: 'EU-MMA', name: 'Malmö' },
	{ code: 'AP-TYO', name: 'Tokyo' },
	{ code: 'AP-SYD', name: 'Sydney' },
];

export interface DemoPerson {
	email: string;
	name: string;
	detail?: string;
}

export const DEMO_PEOPLE: readonly DemoPerson[] = [
	{
		detail: 'Finance',
		email: 'anna.schmidt@example.com',
		name: 'Schmidt, Anna Marie',
	},
	{
		detail: 'Operations',
		email: 'john.carter@example.com',
		name: 'Carter, John Paul',
	},
	{ email: 'mj.wilson@example.com', name: 'Wilson, Mary Jane' },
	{
		detail: 'Contractor',
		email: 'peter.novak@example.org',
		name: 'Novak, Peter',
	},
	{ email: 'camille.laurent@example.com', name: 'Laurent, Camille' },
	{
		detail: 'Legal',
		email: 'sofia.rossi@example.com',
		name: 'Rossi, Sofia',
	},
	{ email: 'annalisa.wilson@example.org', name: 'Wilson, Annalisa' },
];

export interface DemoItem {
	code: string;
	name: string;
}

const ITEM_NAMES = [
	'Ballpoint pen, blue',
	'Copy paper A4, 500 sheets',
	'Packing tape, 48 mm',
	'Cardboard box, 40 × 30 cm',
	'Shipping label, roll of 500',
	'Bubble wrap, 10 m',
	'Permanent marker, black',
	'Sticky notes, 76 mm',
	'Cable tie, 20 cm',
	'Stapler, full strip',
	'Cleaning cloth, microfibre',
	'Desk lamp, LED',
];

/** The batch an item is of, after the first ones of each name. */
const batchOf = (index: number) =>
	index < ITEM_NAMES.length
		? ''
		: ` · batch ${Math.floor(index / ITEM_NAMES.length)}`;

/** 120 items of a warehouse, the same on every load: what a code typed in a grid is. */
export const DEMO_ITEMS: readonly DemoItem[] = Array.from(
	{ length: 120 },
	(_, index) => ({
		code: String(200_300 + index * 7),
		name: ITEM_NAMES[index % ITEM_NAMES.length] + batchOf(index),
	}),
);

/** The stores an item is sent from. */
export const DEMO_STORES = ['NORTH', 'SOUTH', 'EAST'] as const;

/** Chapters of ICD-10, some with their blocks: the trees of the catalog. */
export const ICD10: TreeNode[] = [
	{
		id: 'S00-T98',
		description: 'S00-T98',
		label: 'Injury, poisoning and certain other consequences of external causes',
		children: [
			{
				id: 'S30-S39',
				description: 'S30-S39',
				label: 'Injuries to the abdomen, lower back, lumbar spine and pelvis',
				children: [
					{
						id: 'S33',
						description: 'S33',
						label: 'Dislocation, sprain and strain of joints and ligaments of lumbar spine and pelvis',
					},
					{
						id: 'S32',
						description: 'S32',
						label: 'Fracture of lumbar spine and pelvis',
					},
				],
			},
			{
				id: 'S60-S69',
				description: 'S60-S69',
				label: 'Injuries to the wrist and hand',
			},
		],
	},
	{
		id: 'M00-M99',
		description: 'M00-M99',
		hasChildren: true,
		label: 'Diseases of the musculoskeletal system and connective tissue',
	},
	{
		id: 'Z00-Z99',
		description: 'Z00-Z99',
		label: 'Factors influencing health status',
	},
];

const DORSOPATHIES: TreeNode[] = [
	{ id: 'M54', description: 'M54', label: 'Dorsalgia' },
	{
		id: 'M51',
		description: 'M51',
		label: 'Other intervertebral disc disorders',
	},
];

/** A level that arrives from an API: here, after a moment. */
export const loadChapter = (_node: TreeNode, signal: AbortSignal) =>
	new Promise<TreeNode[]>((resolve, reject) => {
		const timer = setTimeout(() => resolve(DORSOPATHIES), 600);

		signal.addEventListener('abort', () => {
			clearTimeout(timer);
			reject(new DOMException('Load aborted', 'AbortError'));
		});
	});

/**
 * The time a demo service takes to answer.
 *
 * @param ms - milliseconds
 *
 * @returns promise that resolves after them
 */
export const wait = (ms: number) =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, ms);
	});
