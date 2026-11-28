import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { PickerField, type PickerFieldProps } from './PickerField.tsx';

const LABELS = {
	clear: 'Limpiar',
	dialog: 'Elegir fecha',
	format: 'Formato: día, mes y año',
	open: 'Abrir calendario',
};

const TODAY = '2026-11-16';
const EXPANDED = 'aria-expanded';

const pickerOf = (
	state: Partial<PickerFieldProps['picker']> = {},
): PickerFieldProps['picker'] => ({
	closeOnEscape: vi.fn(),
	handleBlur: vi.fn(),
	handleChange: vi.fn(),
	handleKeyDown: vi.fn(),
	isOpen: false,
	pick: vi.fn(),
	text: '05-11-2026',
	toggle: vi.fn(),
	value: '2026-11-05',
	...state,
});

const renderField = (props: Partial<PickerFieldProps> = {}) => {
	const picker = props.picker ?? pickerOf();
	const input = createRef<HTMLInputElement>();
	const root = createRef<HTMLDivElement>();

	render(
		<>
			<form aria-label='Filtros' id='filters' />
			<PickerField
				field={{ 'aria-label': 'Fecha' }}
				icon='calendar'
				input={input}
				labels={LABELS}
				message={undefined}
				placeholder='dd-mm-aaaa'
				root={root}
				shortcut={{ disabled: false, label: 'Hoy', value: TODAY }}
				size='md'
				{...props}
				picker={picker}
			>
				<p>Noviembre</p>
			</PickerField>
		</>,
	);

	return { input, picker, root };
};

const field = () => screen.getByRole('textbox', { name: 'Fecha' });
const opener = () => screen.getByRole('button', { name: LABELS.open });
const dialog = () => screen.getByRole('dialog', { name: LABELS.dialog });
const sent = () =>
	new FormData(screen.getByRole<HTMLFormElement>('form')).getAll('date');

describe(PickerField, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('is a text input with what it holds, its format said to assistive technology', () => {
		renderField();

		expect(field()).toHaveValue('05-11-2026');
		expect(field()).toHaveAttribute('placeholder', 'dd-mm-aaaa');
		expect(field()).toHaveAccessibleDescription(LABELS.format);
		expect(field()).not.toHaveAttribute('aria-invalid');
	});

	test('gives its refs their elements, and its wrapper the class given', () => {
		const ref = createRef<HTMLInputElement>();
		const { input, root } = renderField({ className: 'extra', ref });

		expect(input.current).toBe(field());
		expect(ref.current).toBe(field());
		expect(root.current).toHaveClass('extra');
		expect(root.current).toContainElement(field());
	});

	test('gives the input what the picker was given for it', () => {
		renderField({
			field: {
				'aria-describedby': 'hint',
				'aria-label': 'Fecha',
				placeholder: 'día-mes-año',
				readOnly: true,
			},
		});

		expect(field()).toHaveAttribute('placeholder', 'día-mes-año');
		expect(field()).toHaveAttribute('readonly');
		expect(field()).toHaveAttribute(
			'aria-describedby',
			expect.stringContaining('hint'),
		);
	});

	test('wires the input and the wrapper to the handlers of the picker', async () => {
		const { picker } = renderField();

		await userEvent.type(field(), '1');
		await userEvent.tab();

		expect(picker.handleKeyDown).toHaveBeenCalled();
		expect(picker.handleChange).toHaveBeenCalledOnce();
		expect(picker.handleBlur).toHaveBeenCalled();
	});

	test('has a button that says its panel is closed, and toggles it', async () => {
		const { picker } = renderField();

		expect(opener()).toHaveAttribute(EXPANDED, 'false');
		expect(opener()).toHaveAttribute('aria-haspopup', 'dialog');
		expect(opener()).not.toHaveAttribute('aria-controls');
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		await userEvent.click(opener());

		expect(picker.toggle).toHaveBeenCalledOnce();
	});

	test('opens a dialog that is not modal, with what the picker puts in it', () => {
		renderField({ picker: pickerOf({ isOpen: true }) });

		expect(dialog()).toHaveAttribute('aria-modal', 'false');
		expect(opener()).toHaveAttribute('aria-controls', dialog().id);
		expect(opener()).toHaveAttribute(EXPANDED, 'true');
		expect(within(dialog()).getByText('Noviembre')).toBeInTheDocument();
	});

	test('picks its shortcut or nothing from the foot of the panel, and hears its keys', async () => {
		const { picker } = renderField({
			picker: pickerOf({ isOpen: true }),
		});
		const panel = within(dialog());

		await userEvent.click(panel.getByRole('button', { name: 'Hoy' }));

		expect(picker.pick).toHaveBeenLastCalledWith(TODAY);

		await userEvent.click(
			panel.getByRole('button', { name: LABELS.clear }),
		);

		expect(picker.pick).toHaveBeenLastCalledWith('');

		await userEvent.keyboard('{Escape}');

		expect(picker.closeOnEscape).toHaveBeenCalled();
	});

	test('keeps its shortcut from being picked when it is out of the limits', () => {
		renderField({
			picker: pickerOf({ isOpen: true }),
			shortcut: { disabled: true, label: 'Hoy', value: TODAY },
		});

		expect(screen.getByRole('button', { name: 'Hoy' })).toBeDisabled();
	});

	test('has only «Limpiar» in its foot without a shortcut', () => {
		renderField({
			picker: pickerOf({ isOpen: true }),
			shortcut: undefined,
		});

		expect(
			screen.queryByRole('button', { name: 'Hoy' }),
		).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Limpiar' })).toBeVisible();
	});

	test('says what is wrong under the field, which is then invalid', () => {
		renderField({ message: 'Fecha no válida' });

		expect(field()).toBeInvalid();
		expect(field()).toHaveAccessibleDescription(
			`${LABELS.format} Fecha no válida`,
		);
		expect(screen.getByText('Fecha no válida')).toHaveAttribute(
			'aria-live',
			'polite',
		);
	});

	test('sends its value under its name, to the form it was told', () => {
		renderField({
			field: { 'aria-label': 'Fecha', form: 'filters' },
			name: 'date',
		});

		expect(sent()).toStrictEqual(['2026-11-05']);
		expect(field()).not.toHaveAttribute('name');
	});

	test('sends nothing without a name', () => {
		renderField({ field: { 'aria-label': 'Fecha', form: 'filters' } });

		expect(sent()).toStrictEqual([]);
	});

	test('is disabled whole, and then sends nothing', () => {
		renderField({
			disabled: true,
			field: { 'aria-label': 'Fecha', form: 'filters' },
			name: 'date',
		});

		expect(field()).toBeDisabled();
		expect(opener()).toBeDisabled();
		expect(sent()).toStrictEqual([]);
	});
});
