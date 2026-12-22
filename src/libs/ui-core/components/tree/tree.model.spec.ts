import { describe, expect, test } from 'vitest';
import {
	checkState,
	checkStates,
	type ChildrenOf,
	inTreeOrder,
	isAllChecked,
	isParent,
	subtreeIds,
	toggleChecked,
	type TreeNode,
	visibleNodes,
} from './tree.model.ts';

const NODES: TreeNode[] = [
	{
		id: 'a',
		label: 'A',
		children: [
			{ id: 'a1', label: 'A1' },
			{
				id: 'a2',
				label: 'A2',
				children: [
					{ id: 'a2x', label: 'A2X' },
					{ id: 'a2y', label: 'A2Y' },
				],
			},
		],
	},
	{ id: 'b', hasChildren: true, label: 'B' },
	{ id: 'c', label: 'C' },
];

const known: ChildrenOf = (node) => node.children;

const all = (level: readonly TreeNode[]): TreeNode[] =>
	level.flatMap((node) => [node, ...all(node.children ?? [])]);

const find = (id: string, level: readonly TreeNode[] = NODES) => {
	const found = all(level).find((node) => node.id === id);

	if (!found) throw new Error(id);

	return found;
};

describe('tree model', () => {
	test('a node opens when it has children, known or to load', () => {
		expect(
			['a', 'b', 'c', 'a1'].map((id) => isParent(find(id), known, true)),
		).toStrictEqual([true, true, false, false]);
	});

	test('a node with nothing to show does not open: no way to load, or nothing came', () => {
		const loadedEmpty: ChildrenOf = () => [];

		expect(isParent(find('b'), known, false)).toBe(false);
		expect(isParent(find('b'), loadedEmpty, true)).toBe(false);
	});

	test('all is checked in a node when what can be is, disabled ones aside', () => {
		const node: TreeNode = {
			id: 'p',
			label: 'P',
			children: [
				{ id: 'p1', label: 'P1' },
				{ id: 'p2', disabled: true, label: 'P2' },
			],
		};

		expect(isAllChecked(node, new Set(['p1']), known)).toBe(true);
		expect(isAllChecked(node, new Set(), known)).toBe(false);
		expect(isAllChecked(find('c'), new Set(['c']), known)).toBe(true);
	});

	test('checking what a search left of a node does not check what it hides', () => {
		const shown = { ...find('a2'), children: [find('a2x')] };

		expect(toggleChecked(NODES, [], shown, true, known)).toStrictEqual([
			'a2x',
		]);
	});

	test('shows the roots and the children of the open nodes, with their place', () => {
		const visible = visibleNodes(NODES, new Set(['a', 'a2']), known);

		expect(
			visible.map(({ parentId, level, node, position, siblings }) => [
				node.id,
				level,
				position,
				siblings,
				parentId,
			]),
		).toStrictEqual([
			['a', 1, 1, 3, undefined],
			['a1', 2, 1, 2, 'a'],
			['a2', 2, 2, 2, 'a'],
			['a2x', 3, 1, 2, 'a2'],
			['a2y', 3, 2, 2, 'a2'],
			['b', 1, 2, 3, undefined],
			['c', 1, 3, 3, undefined],
		]);
	});

	test('an open node under a closed one stays out of sight', () => {
		expect(
			visibleNodes(NODES, new Set(['a2', 'b']), known).map(
				({ node }) => node.id,
			),
		).toStrictEqual(['a', 'b', 'c']);
	});

	test('a subtree is the node and all it holds', () => {
		expect(subtreeIds(find('a'), known)).toStrictEqual([
			'a',
			'a1',
			'a2',
			'a2x',
			'a2y',
		]);
	});

	test('checking a parent checks all it holds; its parent follows when complete', () => {
		const once = toggleChecked(NODES, ['a1'], find('a2'), true, known);

		expect(once).toStrictEqual(['a', 'a1', 'a2', 'a2x', 'a2y']);
	});

	test('unchecking a child unchecks its parents only', () => {
		const all = ['a', 'a1', 'a2', 'a2x', 'a2y'];

		expect(
			toggleChecked(NODES, all, find('a2x'), false, known),
		).toStrictEqual(['a1', 'a2y']);
	});

	test('a disabled node keeps its state, and so does a parent waiting on it', () => {
		const nodes: TreeNode[] = [
			{
				id: 'p',
				label: 'P',
				children: [
					{ id: 'p1', label: 'P1' },
					{ id: 'p2', disabled: true, label: 'P2' },
				],
			},
		];

		expect(toggleChecked(nodes, [], nodes[0], true, known)).toStrictEqual([
			'p1',
		]);
	});

	test('a disabled parent is never checked by its children', () => {
		const nodes: TreeNode[] = [
			{
				id: 'p',
				children: [{ id: 'p1', label: 'P1' }],
				disabled: true,
				label: 'P',
			},
		];

		expect(
			toggleChecked(nodes, [], find('p1', nodes), true, known),
		).toStrictEqual(['p1']);
	});

	test('a node not loaded keeps its own state', () => {
		expect(toggleChecked(NODES, [], find('b'), true, known)).toStrictEqual([
			'b',
		]);
	});

	test('orders ids as the tree does, unknown ones last', () => {
		expect(
			inTreeOrder(NODES, new Set(['a2x', 'c', 'zz']), known),
		).toStrictEqual(['a2x', 'c', 'zz']);
	});

	test('a node is checked, in part or not', () => {
		const checked = new Set(['a2x']);

		expect(
			['a', 'a2', 'a2x', 'a1'].map((id) =>
				checkState(find(id), checked, known),
			),
		).toStrictEqual(['mixed', 'mixed', 'true', 'false']);
	});

	test('says the state of every known node in one pass, as checkState does for one', () => {
		for (const ids of [
			[],
			['a2x'],
			['a', 'a1', 'a2', 'a2x', 'a2y'],
			['b'],
			['a1', 'c'],
		]) {
			const checked = new Set(ids);
			const states = checkStates(NODES, checked, known);

			expect(Object.fromEntries(states)).toStrictEqual(
				Object.fromEntries(
					all(NODES).map((node) => [
						node.id,
						checkState(node, checked, known),
					]),
				),
			);
		}
	});

	test('takes the children loaded for a node into its state', () => {
		const loaded: ChildrenOf = (node) =>
			node.id === 'b' ? [{ id: 'b1', label: 'B1' }] : node.children;

		expect(checkStates(NODES, new Set(['b1']), loaded).get('b')).toBe(
			'mixed',
		);
	});
});
