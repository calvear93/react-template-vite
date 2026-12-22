import { describe, expect, test } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { type TreeNode } from '../tree/tree.model.ts';
import {
	filterTree,
	indexNodes,
	pathOf,
	topChecked,
	withLoaded,
} from './tree-select.model.ts';

inChile();

const NODES: TreeNode[] = [
	{
		id: 'S00',
		label: 'Traumatismos',
		children: [
			{
				id: 'S30',
				label: 'Abdomen y región lumbar',
				children: [
					{ id: 'S33', description: 'S33', label: 'Esguince lumbar' },
					{ id: 'S32', label: 'Fractura de pelvis' },
				],
			},
			{ id: 'S60', label: 'Muñeca y mano' },
		],
	},
	{ id: 'M00', hasChildren: true, label: 'Osteomuscular' },
];

const LOADED = new Map<string, readonly TreeNode[]>([
	['M00', [{ id: 'M54', label: 'Dorsalgia' }]],
]);

const index = indexNodes(NODES, LOADED);
const ids = (nodes: readonly TreeNode[]): string[] =>
	nodes.flatMap((node) => [node.id, ...ids(node.children ?? [])]);

describe(indexNodes, () => {
	test('knows every node, given or loaded, with its parent', () => {
		expect([...index.keys()]).toStrictEqual([
			'S00',
			'S30',
			'S33',
			'S32',
			'S60',
			'M00',
			'M54',
		]);
		expect(index.get('S33')?.parentId).toBe('S30');
		expect(index.get('M54')?.parentId).toBe('M00');
		expect(index.get('S00')?.parentId).toBeUndefined();
	});
});

describe(withLoaded, () => {
	test('puts the children loaded in their place, and leaves the rest as it is', () => {
		expect(withLoaded(NODES, new Map())).toBe(NODES);
		expect(ids(withLoaded(NODES, LOADED))).toStrictEqual([...index.keys()]);
	});
});

describe(pathOf, () => {
	test('names a node by the labels from its root', () => {
		expect(pathOf('S33', index)).toStrictEqual([
			'Traumatismos',
			'Abdomen y región lumbar',
			'Esguince lumbar',
		]);
	});

	test('names nothing for a node it does not know', () => {
		expect(pathOf('X', index)).toStrictEqual([]);
	});
});

describe(filterTree, () => {
	test('leaves the tree as it is without a search', () => {
		expect(filterTree(NODES, LOADED, '  ')).toStrictEqual({
			expand: [],
			first: undefined,
			nodes: NODES,
		});
	});

	test('keeps what matches, accents aside, with its ancestors opened', () => {
		const { expand, nodes } = filterTree(NODES, LOADED, 'pelvis');

		expect(ids(nodes)).toStrictEqual(['S00', 'S30', 'S32']);
		// the ids to open: a set, whatever their order
		expect([...expand].sort()).toStrictEqual(['S00', 'S30']);
	});

	test('matches the description of a node too', () => {
		expect(ids(filterTree(NODES, LOADED, 's33').nodes)).toStrictEqual([
			'S00',
			'S30',
			'S33',
		]);
	});

	test('keeps a matching node whole, and searches what was loaded', () => {
		expect(ids(filterTree(NODES, LOADED, 'abdomen').nodes)).toStrictEqual([
			'S00',
			'S30',
			'S33',
			'S32',
		]);
		expect(ids(filterTree(NODES, LOADED, 'dorsalgia').nodes)).toStrictEqual(
			['M00', 'M54'],
		);
	});

	test('matches by words, in any order: «perez juan» finds «Juan Pérez»', () => {
		const people: TreeNode[] = [
			{
				id: 'team',
				label: 'Equipo',
				children: [
					{ id: 'jp', label: 'Juan Pérez' },
					{ id: 'js', label: 'Juan Soto' },
				],
			},
		];

		expect(
			ids(filterTree(people, new Map(), 'perez juan').nodes),
		).toStrictEqual(['team', 'jp']);
	});

	test('finds a word in the label and another in the description', () => {
		expect(
			ids(filterTree(NODES, LOADED, 's33 esguince').nodes),
		).toStrictEqual(['S00', 'S30', 'S33']);
	});

	test('searches a node again when its label changes', () => {
		const node = { id: 'a', label: 'Cadera' };

		expect(filterTree([node], new Map(), 'cadera').nodes).toHaveLength(1);

		node.label = 'Rodilla';

		expect(filterTree([node], new Map(), 'rodilla').nodes).toHaveLength(1);
	});

	test('filters once for the same nodes and search', () => {
		expect(filterTree(NODES, LOADED, 'pelvis')).toBe(
			filterTree(NODES, LOADED, 'pelvis'),
		);
		expect(filterTree(NODES, LOADED, 'pelvis')).not.toBe(
			filterTree(NODES, new Map(), 'pelvis'),
		);
	});

	test('keeps a node still to load that matches, ready to load', () => {
		const { nodes } = filterTree(NODES, new Map(), 'osteo');

		expect(nodes).toStrictEqual([NODES[1]]);
	});

	test('says the first match, disabled ones aside', () => {
		const nodes: TreeNode[] = [
			{ id: 'a', disabled: true, label: 'Cadera' },
			{ id: 'b', label: 'Cadera derecha' },
		];

		expect(filterTree(nodes, new Map(), 'cadera').first).toBe('b');
		expect(filterTree(NODES, LOADED, 'pelvis').first).toBe('S32');
	});

	test('opens a match that holds another', () => {
		expect(filterTree(NODES, LOADED, 'lumbar').expand).toContain('S30');
	});

	test('leaves nothing when nothing matches', () => {
		expect(filterTree(NODES, LOADED, 'cráneo').nodes).toStrictEqual([]);
	});
});

describe(topChecked, () => {
	test('names the checked nodes whose parent is not checked', () => {
		expect(
			topChecked(['S00', 'S30', 'S33', 'S32', 'S60', 'M54'], index),
		).toStrictEqual(['S00', 'M54']);
	});

	test('keeps a checked node it does not know', () => {
		expect(topChecked(['X'], index)).toStrictEqual(['X']);
	});
});
