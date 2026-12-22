import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { type TreeNode } from './tree.model.ts';
import { Tree, type TreeProps } from './Tree.tsx';

inChile();

const TRAUMA = 'Traumatismos y envenenamientos';
const ABDOMEN = 'Abdomen, región lumbosacra y pelvis';
const SPRAIN = 'Luxación y esguince lumbar';
const FRACTURE = 'Fractura de vértebra lumbar';
const HAND = 'Muñeca y mano';
const MUSCLE = 'Sistema osteomuscular';
const FACTORS = 'Factores que influyen en la salud';
const BACK_PAIN = 'Dorsalgia';
const RETRY = 'No se pudo cargar. Reintentar';
const LABEL = 'Capítulos CIE-10';

const EXPANDED = 'aria-expanded';
const CHECKED = 'aria-checked';
const SELECTED = 'aria-selected';
const LEVEL = 'aria-level';
/** Where a row is: what a flat list of rows says of each, in the place of nesting them. */
const PLACE = [LEVEL, 'aria-posinset', 'aria-setsize'];

const NODES: TreeNode[] = [
	{
		id: 'S00-T98',
		description: 'S00-T98',
		label: TRAUMA,
		children: [
			{
				id: 'S30-S39',
				label: ABDOMEN,
				children: [
					{ id: 'S33', label: SPRAIN },
					{ id: 'S32', label: FRACTURE },
				],
			},
			{ id: 'S60-S69', disabled: true, label: HAND },
		],
	},
	{ id: 'M00-M99', hasChildren: true, label: MUSCLE },
	{ id: 'Z00-Z99', label: FACTORS },
];

const LAZY: TreeNode[] = [
	{ id: 'M54', label: BACK_PAIN },
	{ id: 'M51', label: 'Trastornos de disco' },
];

type Loader = (
	node: TreeNode,
	signal: AbortSignal,
) => Promise<readonly TreeNode[]>;

/** An answer that never comes. */
const pending = () => Promise.withResolvers<readonly TreeNode[]>().promise;

const renderTree = (props: Partial<TreeProps> = {}) =>
	render(<Tree label={LABEL} nodes={NODES} {...props} />);

const item = (name: string) => screen.getByRole('treeitem', { name });

const press = async (keys: string) => {
	await userEvent.keyboard(keys);
};

const pressOn = async (text: string) => {
	await userEvent.click(screen.getByText(text));
};

const isFocused = (name: string) => item(name).matches(':focus');

const focusRetry = () => {
	act(() => {
		screen.getByRole('treeitem', { name: RETRY }).focus();
	});
};

describe(Tree, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('is a named tree of its roots, in their order', () => {
		renderTree({ className: 'extra' });

		expect(screen.getByRole('tree', { name: LABEL })).toHaveClass('extra');
		expect(screen.getAllByRole('treeitem')).toStrictEqual([
			item(TRAUMA),
			item(MUSCLE),
			item(FACTORS),
		]);
	});

	test('says the level, the place and the state of each node', () => {
		renderTree({ loadChildren: pending });

		const first = item(TRAUMA);

		expect(
			[...PLACE, EXPANDED].map((name) => first.getAttribute(name)),
		).toStrictEqual(['1', '1', '3', 'false']);
		expect(first).toHaveAccessibleDescription('S00-T98');
		// a node to load opens too; a leaf does not
		expect(item(MUSCLE)).toHaveAttribute(EXPANDED, 'false');
		expect(item(FACTORS)).not.toHaveAttribute(EXPANDED);
	});

	test('is one Tab stop', () => {
		renderTree();

		expect(
			screen.getAllByRole('treeitem').map((element) => element.tabIndex),
		).toStrictEqual([0, -1, -1]);
	});

	test('opens and closes a parent with a press, its children the rows under it', async () => {
		const onExpandedChange = vi.fn();

		renderTree({ onExpandedChange });
		await pressOn(TRAUMA);

		expect(item(TRAUMA)).toHaveAttribute(EXPANDED, 'true');
		// one flat list: the level, the place and the set of a row say whose child it is
		expect(screen.getAllByRole('treeitem')).toStrictEqual([
			item(TRAUMA),
			item(ABDOMEN),
			item(HAND),
			item(MUSCLE),
			item(FACTORS),
		]);
		expect(
			[ABDOMEN, HAND].map((name) =>
				PLACE.map((attribute) => item(name).getAttribute(attribute)),
			),
		).toStrictEqual([
			['2', '1', '2'],
			['2', '2', '2'],
		]);
		expect(onExpandedChange).toHaveBeenLastCalledWith(['S00-T98']);

		await pressOn(TRAUMA);

		expect(screen.getAllByRole('treeitem')).toHaveLength(3);
	});

	test('names each node by its own label, whatever its place', () => {
		renderTree({ defaultExpanded: ['S00-T98', 'S30-S39'] });

		expect(
			screen
				.getAllByRole('treeitem')
				.map((element) => element.getAttribute('aria-labelledby')),
		).toSatisfy((ids: string[]) => new Set(ids).size === ids.length);
		expect(item(SPRAIN)).toHaveAttribute(LEVEL, '3');
	});

	test('moves down and up through what is in sight, and to the ends', async () => {
		renderTree({ defaultExpanded: ['S00-T98'] });

		await userEvent.tab();
		await press('{ArrowDown}{ArrowDown}');
		const second = isFocused(HAND);

		await press('{End}{ArrowDown}');
		const last = isFocused(FACTORS);

		await press('{Home}{ArrowUp}');

		expect([second, last, isFocused(TRAUMA)]).toStrictEqual([
			true,
			true,
			true,
		]);
	});

	test('→ opens a parent, then goes into it; on a leaf it does nothing', async () => {
		renderTree();

		await userEvent.tab();
		await press('{ArrowRight}');
		const opened = item(TRAUMA).getAttribute(EXPANDED);
		const stayed = isFocused(TRAUMA);

		await press('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');

		expect([opened, stayed]).toStrictEqual(['true', true]);
		expect(item(SPRAIN)).toHaveFocus();
		expect(item(SPRAIN)).toHaveAttribute('tabindex', '0');
	});

	test('← goes up to the parent, then closes it; on a closed root it stays', async () => {
		renderTree({ defaultExpanded: ['S00-T98', 'S30-S39'] });

		await userEvent.tab();
		await press('{ArrowDown}{ArrowDown}{ArrowLeft}');
		const wentUp = isFocused(ABDOMEN);

		await press('{ArrowLeft}');
		const closed = item(ABDOMEN).getAttribute(EXPANDED);

		await press('{End}{ArrowLeft}');

		expect([wentUp, closed]).toStrictEqual([true, 'false']);
		expect(item(FACTORS)).toHaveFocus();
	});

	test('* opens every sibling of the focused node', async () => {
		renderTree({ loadChildren: pending });

		await userEvent.tab();
		await press('*');

		expect(item(TRAUMA)).toHaveAttribute(EXPANDED, 'true');
		expect(item(MUSCLE)).toHaveAttribute(EXPANDED, 'true');
	});

	test('goes to the next node starting with a letter, without accents', async () => {
		renderTree();

		await userEvent.tab();
		await press('f');
		const first = isFocused(FACTORS);

		await press('s');

		expect(first).toBe(true);
		expect(item(MUSCLE)).toHaveFocus();
	});

	test('a letter no node starts with, or a shortcut, leaves the focus', async () => {
		renderTree();

		await userEvent.tab();
		await press('q{Control>}f{/Control}');

		expect(item(TRAUMA)).toHaveFocus();
	});

	test('the letters typed in a row make one search; a pause starts another', async () => {
		const now = vi.spyOn(Date, 'now').mockReturnValue(10_000);

		renderTree({ defaultExpanded: ['S00-T98', 'S30-S39'] });

		await userEvent.tab();
		await press('fr');
		const word = isFocused(FRACTURE);

		// a pause longer than half a second
		now.mockReturnValue(10_600);
		await press('l');

		expect(word).toBe(true);
		expect(item(SPRAIN)).toHaveFocus();
	});

	test('selects one node with a press, leaving a parent closed', async () => {
		renderTree({ loadChildren: pending, selectable: true });

		expect(screen.getByRole('tree')).not.toHaveAttribute(
			'aria-multiselectable',
		);

		await pressOn(MUSCLE);

		expect(item(MUSCLE)).toHaveAttribute(SELECTED, 'true');
		expect(item(MUSCLE)).toHaveAttribute(EXPANDED, 'false');
		expect(item(FACTORS)).toHaveAttribute(SELECTED, 'false');
	});

	test('selects with Enter or Space', async () => {
		const onValueChange = vi.fn();

		renderTree({ onValueChange, selectable: true });

		await userEvent.tab();
		await press('{End}{Enter}');
		await press('{Home}{ }');

		expect(onValueChange.mock.calls).toStrictEqual([
			['Z00-Z99'],
			['S00-T98'],
		]);
	});

	test('the chevron of a selectable parent opens it without selecting it', async () => {
		const onValueChange = vi.fn();

		renderTree({ onValueChange, selectable: true });

		await userEvent.click(within(item(TRAUMA)).getByTitle('Abrir'));

		expect(item(TRAUMA)).toHaveAttribute(EXPANDED, 'true');
		expect(within(item(TRAUMA)).getAllByTitle('Cerrar')).toHaveLength(1);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('a disabled node is reached but never selected', async () => {
		const onValueChange = vi.fn();

		renderTree({
			defaultExpanded: ['S00-T98'],
			onValueChange,
			selectable: true,
		});

		await pressOn(HAND);
		await press('{Enter}');

		expect(item(HAND)).toHaveAttribute('aria-disabled', 'true');
		expect(item(HAND)).toHaveFocus();
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('the Tab stop starts on the selected node', () => {
		renderTree({
			defaultExpanded: ['S00-T98'],
			selectable: true,
			value: 'S30-S39',
		});

		expect(item(ABDOMEN)).toHaveAttribute('tabindex', '0');
	});

	test('a focused node that closes away gives the Tab stop back', async () => {
		renderTree({ defaultExpanded: ['S00-T98'] });

		await pressOn(HAND);
		await pressOn(TRAUMA);

		expect(
			screen
				.getAllByRole('treeitem')
				.filter((element) => element.tabIndex === 0),
		).toStrictEqual([item(TRAUMA)]);
	});

	test('checks a parent and all it holds; its own parent is in part', async () => {
		const onCheckedChange = vi.fn();

		renderTree({
			checkable: true,
			defaultExpanded: ['S00-T98', 'S30-S39'],
			onCheckedChange,
		});
		await pressOn(ABDOMEN);

		expect(screen.getByRole('tree')).toHaveAttribute(
			'aria-multiselectable',
			'true',
		);
		expect(onCheckedChange).toHaveBeenLastCalledWith([
			'S30-S39',
			'S33',
			'S32',
		]);
		expect(item(SPRAIN)).toHaveAttribute(CHECKED, 'true');
		// its sibling is disabled and unchecked: the chapter is in part
		expect(item(TRAUMA)).toHaveAttribute(CHECKED, 'mixed');
	});

	test('Space and Enter uncheck and check a node, its parent following', async () => {
		renderTree({
			checkable: true,
			defaultChecked: ['S30-S39', 'S33', 'S32'],
			defaultExpanded: ['S00-T98', 'S30-S39'],
		});

		await pressOn(SPRAIN);
		const unchecked = item(SPRAIN).getAttribute(CHECKED);
		const inPart = item(ABDOMEN).getAttribute(CHECKED);

		await press('{ }');
		const whole = item(ABDOMEN).getAttribute(CHECKED);

		await press('{Enter}');

		expect([unchecked, inPart, whole]).toStrictEqual([
			'false',
			'mixed',
			'true',
		]);
		expect(item(SPRAIN)).toHaveAttribute(CHECKED, 'false');
	});

	test('follows the checked nodes it is given', () => {
		renderTree({
			checkable: true,
			checked: ['S33'],
			defaultExpanded: ['S00-T98'],
		});

		expect(item(ABDOMEN)).toHaveAttribute(CHECKED, 'mixed');
		expect(item(HAND)).toHaveAttribute(CHECKED, 'false');
	});

	test('follows the open nodes it is given', async () => {
		const Controlled = () => {
			const [expanded, setExpanded] = useState<readonly string[]>([]);

			return (
				<>
					<button
						onClick={() => setExpanded(['S00-T98'])}
						type='button'
					>
						Abrir todo
					</button>
					<Tree
						expanded={expanded}
						label={LABEL}
						nodes={NODES}
						onExpandedChange={setExpanded}
					/>
				</>
			);
		};

		render(<Controlled />);
		await userEvent.click(
			screen.getByRole('button', { name: 'Abrir todo' }),
		);

		expect(item(TRAUMA)).toHaveAttribute(EXPANDED, 'true');
	});

	test('loads the children of a node when it opens, busy meanwhile', async () => {
		const loadChildren = vi.fn<Loader>(pending);

		renderTree({ loadChildren });
		await pressOn(MUSCLE);

		expect(item(MUSCLE)).toHaveAttribute('aria-busy', 'true');
		expect(within(item(MUSCLE)).getByRole('status')).toHaveTextContent(
			'Cargando',
		);
		expect(loadChildren).toHaveBeenCalledExactlyOnceWith(
			NODES[1],
			expect.any(AbortSignal),
		);
	});

	test('→ on a node still loading keeps the focus on it, not on the next one', async () => {
		renderTree({ loadChildren: pending });
		await pressOn(MUSCLE);
		await press('{ArrowRight}');

		expect(item(MUSCLE)).toHaveAttribute(EXPANDED, 'true');
		expect(isFocused(MUSCLE)).toBe(true);
	});

	test('shows the children loaded, and loads them once', async () => {
		const answer = Promise.withResolvers<readonly TreeNode[]>();
		const loadChildren = vi.fn<Loader>(() => answer.promise);

		renderTree({ loadChildren });
		await pressOn(MUSCLE);
		answer.resolve(LAZY);
		await act(() => answer.promise);

		expect(item(MUSCLE)).not.toHaveAttribute('aria-busy');
		expect(item(BACK_PAIN)).toHaveAttribute(LEVEL, '2');

		// closed and open again: loaded once
		await pressOn(MUSCLE);
		await pressOn(MUSCLE);

		expect(loadChildren).toHaveBeenCalledOnce();
	});

	test('a load that fails offers to try again, with a press or Enter', async () => {
		const loadChildren = vi
			.fn<Loader>()
			.mockRejectedValueOnce(new Error('503'))
			.mockRejectedValueOnce(new Error('503'))
			.mockResolvedValue(LAZY);

		renderTree({ loadChildren });
		await pressOn(MUSCLE);

		await expect(
			screen.findByRole('treeitem', { name: RETRY }),
		).resolves.toHaveAttribute(LEVEL, '2');

		await userEvent.click(screen.getByRole('treeitem', { name: RETRY }));
		await screen.findByRole('treeitem', { name: RETRY });
		focusRetry();
		await press('{Enter}');

		await expect(
			screen.findByRole('treeitem', { name: BACK_PAIN }),
		).resolves.toBeVisible();
		expect(loadChildren).toHaveBeenCalledTimes(3);
	});

	test('from the row that tries again, ← goes back to its node; closing it tries again', async () => {
		const loadChildren = vi
			.fn<Loader>()
			.mockRejectedValueOnce(new Error('503'))
			.mockResolvedValue(LAZY);

		renderTree({ loadChildren });
		await pressOn(MUSCLE);
		await screen.findByRole('treeitem', { name: RETRY });

		focusRetry();
		await press('{ArrowRight}{ArrowLeft}');
		const back = isFocused(MUSCLE);

		await press('{ArrowLeft}{ArrowRight}');

		expect(back).toBe(true);
		await expect(
			screen.findByRole('treeitem', { name: BACK_PAIN }),
		).resolves.toBeVisible();
	});

	test('a checked node brings its loaded children checked', async () => {
		const onCheckedChange = vi.fn();

		renderTree({
			checkable: true,
			defaultChecked: ['M00-M99'],
			onCheckedChange,
			loadChildren: () => Promise.resolve(LAZY),
		});

		await userEvent.click(within(item(MUSCLE)).getByTitle('Abrir'));

		await expect(
			screen.findByRole('treeitem', { name: BACK_PAIN }),
		).resolves.toHaveAttribute(CHECKED, 'true');
		expect(onCheckedChange).toHaveBeenLastCalledWith([
			'M00-M99',
			'M54',
			'M51',
		]);
	});

	test('a load under way stops when the tree goes', async () => {
		const signals: AbortSignal[] = [];
		const { unmount } = renderTree({
			loadChildren: (_node, signal) => {
				signals.push(signal);

				return pending();
			},
		});

		await pressOn(MUSCLE);
		unmount();

		expect(signals.map((signal) => signal.aborted)).toStrictEqual([true]);
	});

	test('an answer after the tree is gone changes nothing', async () => {
		const answer = Promise.withResolvers<readonly TreeNode[]>();
		const { unmount } = renderTree({ loadChildren: () => answer.promise });

		await pressOn(MUSCLE);
		unmount();
		answer.reject(new Error('late'));
		await act(async () => {
			await expect(answer.promise).rejects.toThrow('late');
		});

		expect(screen.queryByRole('tree')).not.toBeInTheDocument();
	});

	test('a node to load with no loader is a leaf: no chevron that opens nothing', async () => {
		renderTree();
		await pressOn(MUSCLE);

		expect(item(MUSCLE)).not.toHaveAttribute(EXPANDED);
		expect(
			within(item(MUSCLE)).queryByTitle('Abrir'),
		).not.toBeInTheDocument();
	});

	test('a node whose load brings nothing is a leaf from then on', async () => {
		renderTree({ loadChildren: () => Promise.resolve([]) });
		await pressOn(MUSCLE);

		await waitFor(() => expect(item(MUSCLE)).not.toHaveAttribute(EXPANDED));
	});

	test('with leavesOnly a parent opens and only a leaf is selected', async () => {
		const onValueChange = vi.fn();

		renderTree({ leavesOnly: true, onValueChange, selectable: true });
		await pressOn(TRAUMA);

		expect(item(TRAUMA)).toHaveAttribute(EXPANDED, 'true');
		expect(item(TRAUMA)).not.toHaveAttribute(SELECTED);
		expect(onValueChange).not.toHaveBeenCalled();

		await pressOn(FACTORS);

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Z00-Z99');
	});

	test('a press on a parent with all it can hold checked unchecks it', async () => {
		const onCheckedChange = vi.fn();

		renderTree({ checkable: true, onCheckedChange });
		await pressOn(TRAUMA);
		await pressOn(TRAUMA);

		expect(onCheckedChange).toHaveBeenLastCalledWith([]);
	});

	test('draws the label it is given and takes the texts given', async () => {
		renderTree({
			labels: { loading: 'Buscando códigos' },
			loadChildren: pending,
			renderLabel: (node) => <strong>{node.id}</strong>,
		});

		await pressOn('M00-M99');

		expect(screen.getByRole('treeitem', { name: 'S00-T98' })).toBeVisible();
		expect(screen.getByRole('status')).toHaveTextContent(
			'Buscando códigos',
		);
	});
});

describe('a long Tree', () => {
	const SECTIONS = 3;
	const EACH = 100;
	const section = (at: number, size: number): TreeNode => ({
		id: `s${at}`,
		label: `Sección ${at + 1}`,
		children: Array.from({ length: size }, (_, child) => ({
			id: `s${at}-${child}`,
			label: `Diagnóstico ${at + 1}.${child + 1}`,
		})),
	});
	const LONG = Array.from({ length: SECTIONS }, (_, at) => section(at, EACH));
	const OPEN = LONG.map((node) => node.id);
	const ROWS = SECTIONS * (EACH + 1);
	const LAST = 'Diagnóstico 3.100';

	const renderLong = (props: Partial<TreeProps> = {}) =>
		render(
			<Tree
				defaultExpanded={OPEN}
				label={LABEL}
				nodes={LONG}
				selectable
				{...props}
			/>,
		);

	const drawn = () => screen.getAllByRole('treeitem').length;
	const gaps = () => screen.queryAllByRole('presentation', { hidden: true });

	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('draws a part of its rows, with the room of the rest', () => {
		renderLong();

		expect(drawn()).toBeLessThan(ROWS / 2);
		expect(item('Sección 1')).toHaveAttribute('tabindex', '0');
		// the room of the rows left out is not a row, and says nothing
		expect(screen.queryByRole('presentation')).not.toBeInTheDocument();
		expect(gaps()).toHaveLength(1);
	});

	test('draws every row up to a hundred', () => {
		renderLong({ nodes: [section(0, 99)] });

		expect(drawn()).toBe(100);
		expect(gaps()).toHaveLength(0);
	});

	test('reaches the last row with End, and comes back with Home', async () => {
		renderLong();

		expect(
			screen.queryByRole('treeitem', { name: LAST }),
		).not.toBeInTheDocument();

		await userEvent.tab();
		await press('{End}');

		expect(isFocused(LAST)).toBe(true);
		expect(
			PLACE.map((name) => item(LAST).getAttribute(name)),
		).toStrictEqual(['2', '100', '100']);
		expect(drawn()).toBeLessThan(ROWS / 2);

		await press('{Home}');

		expect(isFocused('Sección 1')).toBe(true);
	});

	test('draws the rows the scroll of its box reaches, the Tab stop kept', async () => {
		const ROW = 36;
		let scrolled = 0;

		// a box 10 rows high that scrolls the tree: happy-dom lays nothing out
		vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(
			10 * ROW,
		);
		vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
			function rect(this: Element) {
				const role = this.getAttribute('role');

				return {
					height: role === 'treeitem' ? ROW : 0,
					top: role === 'tree' ? -scrolled : 0,
				} as DOMRect;
			},
		);
		render(
			<div data-testid='box' style={{ overflowY: 'auto' }}>
				<Tree defaultExpanded={OPEN} label={LABEL} nodes={LONG} />
			</div>,
		);

		// the 10 in sight and those around them, by steps of 8
		expect(drawn()).toBe(24);

		scrolled = 200 * ROW;
		fireEvent.scroll(screen.getByTestId('box'));

		// the row 200 of the tree: 101 of the first section, then 99 of the second
		await expect(
			screen.findByRole('treeitem', { name: 'Diagnóstico 2.99' }),
		).resolves.toBeVisible();
		expect(
			screen.queryByRole('treeitem', { name: 'Diagnóstico 1.2' }),
		).not.toBeInTheDocument();
		expect(item('Sección 1')).toHaveAttribute('tabindex', '0');
		// the room between the Tab stop and the rows in sight, and that of the rows after them
		expect(gaps()).toHaveLength(2);
	});

	test('goes up from a row out of the rows first drawn', async () => {
		renderLong();
		await userEvent.tab();
		await press('{End}{ArrowUp}');

		expect(isFocused('Diagnóstico 3.99')).toBe(true);
	});

	test('walks past the rows drawn with the arrows', async () => {
		renderLong();
		await userEvent.tab();

		const steps = 60;

		await press('{ArrowDown}'.repeat(steps));

		expect(isFocused(`Diagnóstico 1.${steps}`)).toBe(true);
	});

	test('goes to a row that is not drawn by its first letters, and up to its parent', async () => {
		renderLong();
		await userEvent.tab();
		await press('{End}');
		await press('s');

		expect(isFocused('Sección 1')).toBe(true);

		await press('{End}{ArrowLeft}');

		expect(isFocused('Sección 3')).toBe(true);
	});

	test('keeps the selected row in the page: it is the Tab stop', async () => {
		renderLong({ value: 's2-99' });

		expect(item(LAST)).toHaveAttribute(SELECTED, 'true');

		await userEvent.tab();

		expect(isFocused(LAST)).toBe(true);
	});

	test('picks a row reached out of the rows first drawn', async () => {
		const onValueChange = vi.fn();

		renderLong({ onValueChange });
		await userEvent.tab();
		await press('{End}{Enter}');

		expect(onValueChange).toHaveBeenCalledWith('s2-99');
	});
});
