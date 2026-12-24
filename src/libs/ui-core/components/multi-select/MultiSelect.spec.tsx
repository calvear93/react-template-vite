import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { hintOf } from '../../__mocks__/hint.mock.ts';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { FilterBar } from '../filter-bar/FilterBar.tsx';
import { MultiSelect, type MultiSelectProps } from './MultiSelect.tsx';

inChile();

const REVIEW = 'En revisión';

const STATES: MultiSelectProps['options'] = [
	{
		label: 'En curso',
		options: [
			{ label: 'Abierta', value: 'open' },
			{ label: REVIEW, value: 'review' },
		],
	},
	{
		label: 'Terminadas',
		options: [
			{ label: 'Cerrada', value: 'closed' },
			{ disabled: true, label: 'Anulada', value: 'void' },
		],
	},
];

const CLEAR = 'Limpiar';
const DOWN = '{ArrowDown}';
const EXPANDED = 'aria-expanded';
const SELECTED = 'aria-selected';
const ACTIVE = 'aria-activedescendant';
// the mark is of the pointer: it has no ring
const POINTED = 'data-pointed';

const renderSelect = (props: Partial<MultiSelectProps> = {}) => {
	const onValueChange = vi.fn();

	render(
		<MultiSelect
			aria-label='Estados'
			onValueChange={onValueChange}
			options={STATES}
			{...props}
		/>,
	);

	return onValueChange;
};

const field = () => screen.getByRole('combobox', { name: 'Estados' });
const option = (name: string) => screen.getByRole('option', { name });
const picked = () =>
	screen
		.getAllByRole('option')
		.filter((item) => item.getAttribute(SELECTED) === 'true')
		.map((item) => item.textContent);
// the option the keys are on: the field points at it
const active = () =>
	screen
		.getAllByRole('option')
		.find((item) => item.id === field().getAttribute(ACTIVE))?.textContent;

describe(MultiSelect, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a field that says nothing is picked, its list closed', () => {
		renderSelect({ className: 'extra' });

		expect(field()).toHaveTextContent('Seleccione…');
		expect(field()).toHaveAttribute(EXPANDED, 'false');
		expect(hintOf(field())).toBe('');
		expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
	});

	test('opens a list where several can be picked, the focus still on the field', async () => {
		renderSelect();

		await userEvent.click(field());

		expect(screen.getByRole('listbox')).toHaveAttribute(
			'aria-multiselectable',
			'true',
		);
		expect(field()).toHaveFocus();
		expect(screen.getAllByRole('option')).toHaveLength(4);
		expect(
			screen.queryByRole('combobox', { name: 'Buscar' }),
		).not.toBeInTheDocument();
	});

	test('picks and unpicks options without closing, in the order of the list', async () => {
		const onValueChange = renderSelect();

		await userEvent.click(field());
		await userEvent.click(option('Cerrada'));
		await userEvent.click(option('Abierta'));

		expect(onValueChange.mock.calls).toStrictEqual([
			[['closed']],
			[['open', 'closed']],
		]);
		expect(picked()).toStrictEqual(['Abierta', 'Cerrada']);
		expect(field()).toHaveAttribute(EXPANDED, 'true');

		await userEvent.click(option('Cerrada'));

		expect(picked()).toStrictEqual(['Abierta']);
	});

	test('says what is picked in one line, with how many', () => {
		renderSelect({ defaultValue: ['review', 'open'] });

		// the names, in the order of the list, and the counter
		expect(field()).toHaveTextContent('Abierta, En revisión2');
		expect(hintOf(field())).toBe('Abierta, En revisión');
	});

	test('has no tooltip while what is picked fits, nor with its list open', async () => {
		const { container } = render(
			<MultiSelect
				aria-label='Estados'
				className='extra'
				defaultValue={['open']}
				options={[{ label: 'Abierta', value: 'open' }]}
			/>,
		);
		const box = vi
			.spyOn(HTMLElement.prototype, 'clientWidth', 'get')
			.mockReturnValue(80);
		const text = vi
			.spyOn(HTMLElement.prototype, 'scrollWidth', 'get')
			.mockReturnValue(80);

		expect(hintOf(field())).toBe('');

		text.mockReturnValue(120);

		expect(hintOf(field())).toBe('Abierta');

		await userEvent.click(field());

		expect(hintOf(field())).toBe('');
		// the class of the caller is on what it returns
		const { innerHTML } = container;

		expect(innerHTML).toMatch(/^<\w+ class="[^"]*\bextra\b/u);
		expect(innerHTML.match(/\bextra\b/gu)).toHaveLength(1);

		box.mockRestore();
		text.mockRestore();
	});

	test('counts what is picked in its foot, and clears it from there', async () => {
		const onValueChange = renderSelect({ defaultValue: ['open'] });

		await userEvent.click(field());

		const list = screen.getByRole('listbox');
		const clear = screen.getByRole('button', { name: CLEAR });

		expect(screen.getByText('1 seleccionada')).toBeInTheDocument();

		await userEvent.click(option('Cerrada'));

		expect(screen.getByText('2 seleccionadas')).toBeInTheDocument();

		await userEvent.click(clear);

		expect(onValueChange).toHaveBeenLastCalledWith([]);
		expect(screen.getByText('0 seleccionadas')).toBeInTheDocument();
		// clearing is not leaving: the list is still there
		expect(list).toBeInTheDocument();
	});

	test('does not let a group select its options', async () => {
		const onValueChange = renderSelect();

		await userEvent.click(field());
		await userEvent.click(screen.getByText('En curso'));

		expect(
			within(
				screen.getByRole('group', { name: 'En curso' }),
			).getAllByRole('option'),
		).toHaveLength(2);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(picked()).toStrictEqual([]);
	});

	test('is used from the field with the keyboard: arrows, the ends, Space and Enter', async () => {
		const onValueChange = renderSelect();

		field().focus();
		await userEvent.keyboard(DOWN);

		expect(active()).toBe('Abierta');

		await userEvent.keyboard('{End}');

		// the last one that can be picked: «Anulada» is disabled
		expect(active()).toBe('Cerrada');

		await userEvent.keyboard(' {Home}{Enter}');

		expect(onValueChange).toHaveBeenLastCalledWith(['open', 'closed']);
		expect(field()).toHaveAttribute(EXPANDED, 'true');
	});

	test('keeps the keys on no option, and inside its list, when none can be picked', async () => {
		const onValueChange = renderSelect({
			options: [
				{ disabled: true, label: 'Anulada', value: 'void' },
				{ disabled: true, label: 'Vencida', value: 'expired' },
			],
		});

		await userEvent.click(field());

		expect(field()).not.toHaveAttribute(ACTIVE);

		// up from nowhere and to the end: there is no option to be on
		await userEvent.keyboard('{ArrowUp}');

		expect(field()).not.toHaveAttribute(ACTIVE);

		await userEvent.keyboard('{End}');

		expect(field()).not.toHaveAttribute(ACTIVE);

		await userEvent.keyboard('{ArrowDown}{Home}{Enter}');

		expect(field()).not.toHaveAttribute(ACTIVE);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	test('goes to the option that starts with what is typed, accents aside', async () => {
		renderSelect();

		field().focus();
		await userEvent.keyboard('{ArrowDown}ce');

		expect(active()).toBe('Cerrada');

		await userEvent.keyboard('{Home}');
		// nothing starts with it: the keys stay where they are
		await userEvent.keyboard('z');

		expect(active()).toBe('Abierta');
	});

	test('does not take the Space that picked an option as a press of the field', async () => {
		renderSelect();

		field().focus();
		await userEvent.keyboard(DOWN);
		fireEvent.keyDown(field(), { key: ' ' });

		// not prevented, the browser would turn it into a click that closes the list
		expect(fireEvent.keyUp(field(), { key: ' ' })).toBe(false);
		expect(fireEvent.keyUp(field(), { key: ' ' })).toBe(true);
		expect(picked()).toStrictEqual(['Abierta']);
	});

	test('searches its options when it is asked to', async () => {
		renderSelect({
			labels: { search: 'Buscar estado' },
			searchable: true,
		});

		await userEvent.click(field());

		const search = screen.getByRole('combobox', { name: 'Buscar estado' });

		expect(search).toHaveFocus();

		await userEvent.type(search, 'revision{Enter}');

		expect(
			screen.getAllByRole('option').map((item) => item.textContent),
		).toStrictEqual([REVIEW]);
		expect(picked()).toStrictEqual([REVIEW]);
	});

	test('reaches its foot with Tab, and closes when the focus leaves it', async () => {
		renderSelect({ defaultValue: ['open'] });

		await userEvent.click(field());
		await userEvent.tab();

		expect(screen.getByRole('button', { name: CLEAR })).toHaveFocus();
		expect(field()).toHaveAttribute(EXPANDED, 'true');

		await userEvent.tab();

		expect(field()).toHaveAttribute(EXPANDED, 'false');
	});

	test('closes with Escape from its foot too', async () => {
		renderSelect({ defaultValue: ['open'] });

		await userEvent.click(field());
		await userEvent.tab();
		await userEvent.keyboard('{Escape}');

		expect(field()).toHaveAttribute(EXPANDED, 'false');
		expect(field()).toHaveFocus();
	});

	test('sends one value per option picked, and tells its form of each change', async () => {
		const onChange = vi.fn();

		render(
			<form aria-label='Filtros'>
				<MultiSelect
					aria-label='Estados'
					defaultValue={['open']}
					name='state'
					options={STATES}
				/>
				<button type='reset'>Restablecer</button>
			</form>,
		);

		const form = screen.getByRole<HTMLFormElement>('form');
		const sent = () => new FormData(form).getAll('state');

		form.addEventListener('change', onChange);
		await userEvent.click(field());
		await userEvent.click(option('Cerrada'));

		expect(sent()).toStrictEqual(['open', 'closed']);

		await userEvent.click(screen.getByRole('button', { name: CLEAR }));

		// told of the last value going too: nothing is sent any more
		expect(sent()).toStrictEqual([]);
		expect(onChange).toHaveBeenCalledTimes(2);

		await userEvent.click(
			screen.getByRole('button', { name: 'Restablecer' }),
		);

		expect(sent()).toStrictEqual(['open']);
	});

	test('shows the values it is given when it is controlled', async () => {
		const onValueChange = renderSelect({ value: ['closed'] });

		await userEvent.click(field());
		await userEvent.click(option('Abierta'));

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([
			'open',
			'closed',
		]);
		expect(picked()).toStrictEqual(['Cerrada']);
	});

	test('takes other texts', async () => {
		renderSelect({
			placeholder: 'Todos los estados',
			labels: {
				clear: 'Quitar todo',
				selected: (count) => `${count} elegidos`,
			},
		});

		expect(field()).toHaveTextContent('Todos los estados');

		await userEvent.click(field());

		expect(screen.getByText('0 elegidos')).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'Quitar todo' }),
		).toBeDisabled();
	});

	test('says «Seleccione…» while nothing is picked and no placeholder is given', () => {
		renderSelect();

		expect(field()).toHaveTextContent('Seleccione…');
	});

	test('keeps its count and offers no «Limpiar» when it is not clearable', async () => {
		renderSelect({ clearable: false, defaultValue: ['open'] });

		await userEvent.click(field());

		expect(screen.getByText('1 seleccionada')).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: CLEAR }),
		).not.toBeInTheDocument();
	});

	test('applies the filters of a FilterBar as its options are picked and cleared', async () => {
		const onSubmit = vi.fn<(states: FormDataEntryValue[]) => void>();

		render(
			<FilterBar
				aria-label='Filtros'
				autoSubmit
				onSubmit={(data) => onSubmit(data.getAll('state'))}
			>
				<MultiSelect
					aria-label='Estados'
					name='state'
					options={STATES}
				/>
			</FilterBar>,
		);

		await userEvent.click(field());
		await userEvent.click(option('Abierta'));
		await userEvent.click(option('Cerrada'));
		await userEvent.click(screen.getByRole('button', { name: CLEAR }));

		expect(onSubmit.mock.calls).toStrictEqual([
			[['open']],
			[['open', 'closed']],
			[[]],
		]);
	});

	test('sends nothing with its form while it is disabled', () => {
		render(
			<form aria-label='Datos'>
				<MultiSelect
					aria-label='Estados'
					defaultValue={['open']}
					disabled
					name='state'
					options={STATES}
				/>
			</form>,
		);

		expect(
			new FormData(screen.getByRole<HTMLFormElement>('form')).has(
				'state',
			),
		).toBe(false);
	});

	test('counts what is picked with its own words when those are given as undefined', async () => {
		renderSelect({
			defaultValue: ['open'],
			labels: { clear: undefined, selected: undefined },
		});

		await userEvent.click(field());

		expect(screen.getByText('1 seleccionada')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: CLEAR })).toBeVisible();
	});

	test('reaches every option of a long list by the keys and by the search', async () => {
		const options = Array.from({ length: 2000 }, (_, index) => ({
			label: `Comuna ${index}`,
			value: `c${index}`,
		}));
		const onValueChange = renderSelect({ options, searchable: true });

		field().focus();
		await userEvent.keyboard(DOWN);

		expect(screen.getAllByRole('option').length).toBeLessThan(60);

		await userEvent.keyboard('{ArrowUp}');

		// the keys are on a real option, drawn
		expect(
			screen.getByRole('combobox', { name: 'Buscar' }),
		).toHaveAttribute(ACTIVE, expect.stringMatching(/-0$/u));

		await userEvent.type(
			screen.getByRole('combobox', { name: 'Buscar' }),
			'comuna 1999',
		);
		await userEvent.keyboard('{Enter}');

		expect(onValueChange).toHaveBeenLastCalledWith(['c1999']);
	});

	test('walks a long list with the arrows, the option the keys are on always drawn', async () => {
		const options = Array.from({ length: 500 }, (_, index) => ({
			label: `Comuna ${index}`,
			value: `c${index}`,
		}));

		renderSelect({ defaultValue: ['c450'], options });

		field().focus();
		await userEvent.keyboard('{Enter}');

		expect(active()).toContain('Comuna 450');

		await userEvent.keyboard('{End}');

		expect(active()).toContain('Comuna 499');
		expect(option('Comuna 499')).toHaveAttribute('aria-posinset', '500');
	});

	test('marks no option when a press opens it, so Enter takes none', async () => {
		const onValueChange = renderSelect({ defaultValue: ['review'] });

		await userEvent.click(field());

		expect(active()).toBeUndefined();

		await userEvent.keyboard('{Enter}');

		expect(onValueChange).not.toHaveBeenCalled();

		await userEvent.keyboard(DOWN);

		expect(active()).toBe('Abierta');
	});

	test('marks what is picked when Enter or Space open it', async () => {
		renderSelect({ defaultValue: ['review'] });

		field().focus();
		await userEvent.keyboard('{Enter}');

		expect(active()).toBe(REVIEW);
		expect(screen.getByRole('listbox')).not.toHaveAttribute(POINTED);
	});

	test('has one mark: the pointer moves it, and the arrows go on from there', async () => {
		renderSelect();

		field().focus();
		await userEvent.keyboard(DOWN);
		await userEvent.hover(option(REVIEW));

		expect(active()).toBe(REVIEW);
		expect(screen.getByRole('listbox')).toHaveAttribute(POINTED);

		// a disabled one never has it
		await userEvent.hover(option('Anulada'));

		expect(active()).toBe(REVIEW);
	});

	test('goes on with the arrows from the option pressed, the ring back', async () => {
		renderSelect();

		await userEvent.click(field());
		await userEvent.click(option(REVIEW));

		expect(active()).toBe(REVIEW);

		await userEvent.keyboard(DOWN);

		expect(active()).toBe('Cerrada');
		expect(screen.getByRole('listbox')).not.toHaveAttribute(POINTED);
	});
});

describe('MultiSelect with badges', () => {
	const SITES = ['NTH', 'STH', 'EST', 'WST', 'CTR'].map((code) => ({
		badge: { text: code, tone: 'info' as const },
		label: `${code} · Site ${code}`,
		value: code,
	}));
	const ALL = { badge: { text: 'All' }, label: 'Every site' };
	// what is shown hidden from readers (the badges), who hear the labels instead
	const hidden = (element: HTMLElement) =>
		within(element)
			.queryAllByText(
				(_, node) => node?.getAttribute('aria-hidden') === 'true',
			)
			.map((node) => node.textContent);
	const shown = () => hidden(field());
	const popupWidth = () =>
		screen.getByRole('listbox').parentElement?.style.width;

	// hooks
	afterEach(cleanup);

	// tests
	test('heads each option of the list with its badge, hidden from readers', async () => {
		renderSelect({ options: SITES });

		await userEvent.click(field());

		const first = option('NTH · Site NTH');

		// the box of the option and its badge, both hidden from readers
		expect(hidden(first)).toStrictEqual(['', 'NTH']);
		expect(first).toHaveTextContent('NTHNTH · Site NTH');
		// a field that is not compact gives its list its width
		expect(popupWidth()).not.toBe('');
	});

	test('compact, shows the badges of what is picked, at most three and how many more', () => {
		const { rerender } = render(
			<MultiSelect
				aria-label='Estados'
				compact
				options={SITES}
				value={['NTH', 'STH']}
			/>,
		);

		expect(shown()).toStrictEqual(['NTH', 'STH']);
		expect(
			within(field()).getByText('NTH · Site NTH, STH · Site STH'),
		).toBeInTheDocument();
		expect(hintOf(field())).toBe('NTH · Site NTH, STH · Site STH');

		rerender(
			<MultiSelect
				aria-label='Estados'
				compact
				options={SITES}
				value={SITES.map((site) => site.value)}
			/>,
		);

		// the badges say how many: no count beside them
		expect(shown()).toStrictEqual(['NTH', 'STH', 'EST', '+2']);
	});

	test('compact, says by its label an option without a badge', () => {
		renderSelect({ compact: true, defaultValue: ['open'] });

		expect(shown()).toStrictEqual(['Abierta']);
		expect(within(field()).getAllByText('Abierta')).toHaveLength(2);
	});

	test('compact with nothing picked, shows the badge of its placeholder', () => {
		renderSelect({ compact: true, options: SITES, placeholder: ALL });

		expect(shown()).toStrictEqual(['All']);
		expect(within(field()).getByText('Every site')).toBeInTheDocument();
		expect(hintOf(field())).toBe('Every site');
	});

	test('compact, opens a list as wide as its labels', async () => {
		renderSelect({ compact: true, options: SITES });

		await userEvent.click(field());

		expect(popupWidth()).toBe('');
	});

	test('without compact, says the labels as before, a placeholder object by its label', async () => {
		renderSelect({ options: SITES, placeholder: ALL });

		expect(field()).toHaveTextContent(/^Every site$/u);
		expect(hintOf(field())).toBe('');

		await userEvent.click(field());
		await userEvent.click(option('NTH · Site NTH'));

		expect(field()).toHaveTextContent(/^NTH · Site NTH1$/u);
	});
});
