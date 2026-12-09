import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { Dialog } from '../dialog/Dialog.tsx';
import { Field } from '../field/Field.tsx';
import { type TreeNode } from '../tree/tree.model.ts';
import { TreeSelect, type TreeSelectProps } from './TreeSelect.tsx';

inChile();

const CIE10: TreeNode[] = [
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
			{ id: 'S60', disabled: true, label: 'Muñeca y mano' },
		],
	},
	{ id: 'M00', hasChildren: true, label: 'Osteomuscular' },
	{ id: 'Z00', label: 'Factores de salud' },
];

const EXPANDED = 'aria-expanded';
const TRAUMA = 'Traumatismos';
const LUMBAR = 'Abdomen y región lumbar';
const HEALTH = 'Factores de salud';
const NOTHING = 'Seleccione…';

const field = () => screen.getByRole('combobox', { name: 'Diagnóstico' });
const tree = () => screen.getByRole('tree', { name: 'Opciones' });
const item = (name: RegExp | string) =>
	within(tree()).getByRole('treeitem', { name });
const items = () =>
	within(tree())
		.queryAllByRole('treeitem')
		.map((node) => node.dataset.node);
/** A press on the chevron of a closed node: it opens, and picks nothing. */
const openNode = (name: string) =>
	userEvent.click(within(item(name)).getByTitle('Abrir'));

const renderSelect = (props: Partial<TreeSelectProps> = {}) =>
	render(
		<TreeSelect
			aria-label='Diagnóstico'
			{...({ nodes: CIE10, ...props } as TreeSelectProps)}
		/>,
	);

describe(TreeSelect, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a field that says nothing is chosen, its tree closed', () => {
		renderSelect({ placeholder: 'Elija un capítulo' });

		expect(field()).toHaveTextContent('Elija un capítulo');
		expect(field()).toHaveAttribute(EXPANDED, 'false');
		expect(field()).toHaveAttribute('aria-haspopup', 'tree');
		expect(screen.queryByRole('tree')).not.toBeInTheDocument();
	});

	test('picks a node with a press, says it, and closes on the field', async () => {
		const onValueChange = vi.fn();

		renderSelect({ onValueChange });

		await userEvent.click(field());
		await userEvent.click(item(HEALTH));

		expect(onValueChange).toHaveBeenCalledWith('Z00');
		expect(field()).toHaveTextContent(HEALTH);
		expect(field()).toHaveAttribute(EXPANDED, 'false');
		expect(field()).toHaveFocus();
	});

	test('says where the chosen node is, and opens with it in sight', async () => {
		renderSelect({ defaultValue: 'S33' });

		expect(field()).toHaveTextContent('Esguince lumbar');
		expect(field()).toHaveAttribute(
			'title',
			`${TRAUMA} › ${LUMBAR} › Esguince lumbar`,
		);

		await userEvent.click(field());

		expect(item('Esguince lumbar')).toHaveAttribute(
			'aria-selected',
			'true',
		);
		// without a search box the focus goes into the tree, on the node chosen
		expect(item('Esguince lumbar')).toHaveFocus();
	});

	test('opens a node with its chevron, and picks nothing', async () => {
		const onValueChange = vi.fn();

		renderSelect({ onValueChange });

		await userEvent.click(field());
		await openNode(TRAUMA);

		expect(item(TRAUMA)).toHaveAttribute(EXPANDED, 'true');
		expect(onValueChange).not.toHaveBeenCalled();
		expect(tree()).toBeInTheDocument();
	});

	test('picks with Enter, even the node already chosen, and ignores a disabled one', async () => {
		const onValueChange = vi.fn();

		renderSelect({ defaultValue: 'Z00', onValueChange });

		await userEvent.click(field());
		await userEvent.keyboard('{Enter}');

		expect(onValueChange).toHaveBeenCalledWith('Z00');
		expect(field()).toHaveAttribute(EXPANDED, 'false');

		await userEvent.click(field());
		await openNode(TRAUMA);
		await userEvent.click(item('Muñeca y mano'));

		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(tree()).toBeInTheDocument();
	});

	test('picks with Space, and the field it goes back to does not open again', async () => {
		renderSelect();

		field().focus();
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard(' ');

		expect(field()).toHaveTextContent(TRAUMA);
		expect(field()).toHaveAttribute(EXPANDED, 'false');
	});

	test('searches the tree, accents aside, opening what is above a match', async () => {
		renderSelect({ searchable: true });

		await userEvent.click(field());

		const search = screen.getByRole('searchbox', { name: 'Buscar' });

		expect(search).toHaveFocus();

		await userEvent.type(search, 'region');

		// the match stays whole and closed; the node above it opens
		expect(items()).toStrictEqual(['S00', 'S30']);
		expect(item(TRAUMA)).toHaveAttribute(EXPANDED, 'true');
		expect(item(LUMBAR)).toHaveAttribute(EXPANDED, 'false');

		await userEvent.keyboard('{ArrowDown}');

		expect(item(TRAUMA)).toHaveFocus();
	});

	test('searches by words, in any order', async () => {
		renderSelect({ searchable: true });

		await userEvent.click(field());
		await userEvent.type(
			screen.getByRole('searchbox', { name: 'Buscar' }),
			'lumbar region',
		);

		expect(items()).toStrictEqual(['S00', 'S30']);
	});

	test('says so when the search leaves nothing', async () => {
		renderSelect({ searchable: true });

		await userEvent.click(field());
		await userEvent.type(
			screen.getByRole('searchbox', { name: 'Buscar' }),
			'cráneo',
		);

		expect(screen.queryAllByRole('treeitem')).toHaveLength(0);
		expect(screen.getByRole('status')).toHaveTextContent('Sin resultados');
	});

	test('closes alone with Escape, not the dialog it is in', async () => {
		const onOpenChange = vi.fn();

		render(
			<Dialog onOpenChange={onOpenChange} open title='Nueva atención'>
				<TreeSelect aria-label='Diagnóstico' nodes={CIE10} searchable />
			</Dialog>,
		);

		await userEvent.click(field());
		await userEvent.keyboard('{Escape}');

		expect(field()).toHaveAttribute(EXPANDED, 'false');
		expect(field()).toHaveFocus();
		expect(onOpenChange).not.toHaveBeenCalled();

		await userEvent.keyboard('{Escape}');

		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});

	test('closes with Escape from its tree too, when it has no search box', async () => {
		const onOpenChange = vi.fn();

		render(
			<Dialog onOpenChange={onOpenChange} open title='Nueva atención'>
				<TreeSelect aria-label='Diagnóstico' nodes={CIE10} />
			</Dialog>,
		);

		await userEvent.click(field());

		// no search box: the focus is on the tree, whose keys stop there
		expect(item(TRAUMA)).toHaveFocus();

		await userEvent.keyboard('{Escape}');

		expect(field()).toHaveAttribute(EXPANDED, 'false');
		expect(field()).toHaveFocus();
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	test('closes when the focus or a press goes elsewhere', async () => {
		render(
			<>
				<TreeSelect aria-label='Diagnóstico' nodes={CIE10} />
				<button type='button'>Otro</button>
			</>,
		);

		await userEvent.click(field());
		fireEvent.blur(tree(), {
			relatedTarget: screen.getByRole('button', { name: 'Otro' }),
		});

		expect(field()).toHaveAttribute(EXPANDED, 'false');

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('button', { name: 'Otro' }));

		expect(field()).toHaveAttribute(EXPANDED, 'false');
	});

	test('checks several and names the topmost checked, staying open', async () => {
		const onValueChange = vi.fn();

		renderSelect({
			checkable: true,
			onValueChange,
		} as Partial<TreeSelectProps>);

		await userEvent.click(field());
		await userEvent.click(item(TRAUMA));
		await userEvent.click(item(HEALTH));

		// the disabled «Muñeca y mano» stays out: Traumatismos is checked in part, and the
		// branch under it that is all checked is the one named
		expect(field()).toHaveTextContent(`${LUMBAR}, ${HEALTH}`);
		expect(item(TRAUMA)).toHaveAttribute('aria-checked', 'mixed');
		expect(screen.getByText('2 seleccionados')).toBeInTheDocument();
		expect(onValueChange).toHaveBeenLastCalledWith(
			expect.arrayContaining(['S30', 'S33', 'S32', 'Z00']),
		);
	});

	test('unchecks all from its foot', async () => {
		const onValueChange = vi.fn();

		renderSelect({
			checkable: true,
			defaultValue: ['Z00'],
			onValueChange,
		} as Partial<TreeSelectProps>);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

		expect(onValueChange).toHaveBeenLastCalledWith([]);
		expect(field()).toHaveTextContent(NOTHING);
		expect(screen.getByRole('button', { name: 'Limpiar' })).toBeDisabled();
	});

	test('sends one value with its form', () => {
		render(
			<form aria-label='form'>
				<TreeSelect
					aria-label='Diagnóstico'
					defaultValue='S33'
					name='diagnosis'
					nodes={CIE10}
				/>
			</form>,
		);

		expect(new FormData(screen.getByRole('form')).get('diagnosis')).toBe(
			'S33',
		);
	});

	test('sends every checked node with its form', () => {
		render(
			<form aria-label='form'>
				<TreeSelect
					aria-label='Diagnóstico'
					checkable
					defaultValue={['Z00', 'S32']}
					name='diagnosis'
					nodes={CIE10}
				/>
			</form>,
		);

		expect(
			new FormData(screen.getByRole('form')).getAll('diagnosis'),
		).toStrictEqual(['Z00', 'S32']);
		expect(field()).toHaveTextContent(`${HEALTH}, Fractura de pelvis`);
	});

	test('takes the choice away with its clear button', async () => {
		const onValueChange = vi.fn();

		renderSelect({ clearable: true, defaultValue: 'Z00', onValueChange });

		await userEvent.click(
			screen.getByRole('button', { name: 'Quitar selección' }),
		);

		expect(onValueChange).toHaveBeenCalledWith('');
		expect(field()).toHaveTextContent(NOTHING);
		expect(field()).toHaveFocus();
		expect(
			screen.queryByRole('button', { name: 'Quitar selección' }),
		).not.toBeInTheDocument();
	});

	test('goes back to its first value when its form is reset', async () => {
		render(
			<form>
				<TreeSelect
					aria-label='Diagnóstico'
					defaultValue='Z00'
					nodes={CIE10}
				/>
				<button type='reset'>Limpiar formulario</button>
			</form>,
		);

		await userEvent.click(field());
		await openNode(TRAUMA);
		await userEvent.click(item(LUMBAR));

		expect(field()).toHaveTextContent(LUMBAR);

		await userEvent.click(
			screen.getByRole('button', { name: 'Limpiar formulario' }),
		);

		expect(field()).toHaveTextContent(HEALTH);
	});

	test('names a node it loaded, once picked', async () => {
		const loadChildren = vi.fn(() =>
			Promise.resolve([{ id: 'M54', label: 'Dorsalgia' }]),
		);

		renderSelect({ loadChildren });

		await userEvent.click(field());
		await openNode('Osteomuscular');
		await userEvent.click(
			await screen.findByRole('treeitem', { name: 'Dorsalgia' }),
		);

		expect(field()).toHaveTextContent('Dorsalgia');
		expect(field()).toHaveAttribute('title', 'Osteomuscular › Dorsalgia');
	});

	test('takes its name, hint and error from a Field', () => {
		render(
			<Field error='Elija un diagnóstico' label='Diagnóstico' required>
				<TreeSelect nodes={CIE10} />
			</Field>,
		);

		expect(field()).toHaveAccessibleDescription('Elija un diagnóstico');
		expect(field()).toBeInvalid();
		expect(field()).toBeRequired();
	});

	test('does not open while disabled', async () => {
		renderSelect({ disabled: true });

		await userEvent.click(field());

		expect(field()).toBeDisabled();
		expect(screen.queryByRole('tree')).not.toBeInTheDocument();
	});

	test('takes the texts given', async () => {
		renderSelect({
			checkable: true,
			labels: {
				selected: ['{count} capítulo', '{count} capítulos'],
				tree: 'Capítulos',
			},
		});

		await userEvent.click(field());

		expect(
			screen.getByRole('tree', { name: 'Capítulos' }),
		).toBeInTheDocument();
		expect(screen.getByText('0 capítulos')).toBeInTheDocument();
	});
});
