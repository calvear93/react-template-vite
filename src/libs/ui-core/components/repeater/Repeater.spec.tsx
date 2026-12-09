import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { UiProvider } from '../../theme/Ui.provider.tsx';
import { Repeater, type RepeaterProps } from './Repeater.tsx';

inChile();

interface Contact {
	id: string;
	name: string;
}

const ANA = { id: 'a', name: 'Ana Rojas' };
const LUIS = { id: 'b', name: 'Luis Soto' };
const SOFIA = { id: 'c', name: 'Sofía Díaz' };

let created = 0;

/** A Repeater of contacts that keeps its own items, as an app does. */
const Contacts = ({
	initial = [ANA, LUIS],
	onValueChange,
	...props
}: Partial<Omit<RepeaterProps<Contact>, 'items'>> & {
	initial?: Contact[];
}) => {
	const [items, setItems] = useState(initial);

	return (
		<Repeater
			createItem={() => ({ id: `new-${++created}`, name: '' })}
			getKey={(contact) => contact.id}
			items={items}
			label='Contactos de emergencia'
			labels={{
				add: 'Agregar contacto',
				item: (position) => `Contacto ${position}`,
			}}
			onValueChange={(next) => {
				setItems(next);
				onValueChange?.(next);
			}}
			renderItem={(contact, { label, update }) => (
				<input
					aria-label={`Nombre de ${label}`}
					onChange={(event) =>
						update({ ...contact, name: event.target.value })
					}
					value={contact.name}
				/>
			)}
			{...props}
		/>
	);
};

const REMOVE_FIRST = 'Quitar Contacto 1';

const withProvider = (node: ReactNode) => <UiProvider>{node}</UiProvider>;
const row = (name: string) => screen.getByRole('group', { name });
const add = () => screen.getByRole('button', { name: 'Agregar contacto' });

describe(Repeater, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('draws a named group per item, each with its fields and its «Quitar»', () => {
		render(<Contacts />);

		expect(
			screen.getByRole('group', { name: 'Contactos de emergencia' }),
		).toBeInTheDocument();
		expect(
			within(row('Contacto 2')).getByRole('textbox', {
				name: 'Nombre de Contacto 2',
			}),
		).toHaveValue('Luis Soto');
		expect(
			within(row('Contacto 1')).getByRole('button', {
				name: REMOVE_FIRST,
			}),
		).toBeEnabled();
	});

	test('changes one item through the template of its row', async () => {
		const onValueChange = vi.fn();

		render(<Contacts onValueChange={onValueChange} />);

		await userEvent.type(
			screen.getByRole('textbox', { name: 'Nombre de Contacto 1' }),
			'!',
		);

		expect(onValueChange).toHaveBeenLastCalledWith([
			{ ...ANA, name: 'Ana Rojas!' },
			LUIS,
		]);
	});

	test('adds an item and puts the focus in its first field', async () => {
		render(<Contacts />);

		await userEvent.click(add());

		const field = screen.getByRole('textbox', {
			name: 'Nombre de Contacto 3',
		});

		expect(field).toHaveValue('');
		expect(field).toHaveFocus();
	});

	test('focuses the new row itself when it has nothing to focus', async () => {
		render(<Contacts renderItem={() => <p>Sin campos</p>} />);

		await userEvent.click(add());

		expect(row('Contacto 3')).toHaveFocus();
	});

	test('removes an item and leaves the focus on the row that took its place', async () => {
		render(<Contacts initial={[ANA, LUIS, SOFIA]} />);

		await userEvent.click(
			screen.getByRole('button', { name: 'Quitar Contacto 2' }),
		);

		expect(
			screen.getByRole('textbox', { name: 'Nombre de Contacto 2' }),
		).toHaveValue('Sofía Díaz');
		expect(row('Contacto 2')).toHaveFocus();
	});

	test('leaves the focus on the row before when the last one goes', async () => {
		render(<Contacts />);

		await userEvent.click(
			screen.getByRole('button', { name: 'Quitar Contacto 2' }),
		);

		expect(row('Contacto 1')).toHaveFocus();
	});

	test('shows its empty state and focuses «Agregar» once none is left', async () => {
		render(<Contacts initial={[ANA]} />);

		await userEvent.click(
			screen.getByRole('button', { name: REMOVE_FIRST }),
		);

		expect(
			screen.getByRole('heading', { name: 'No hay elementos' }),
		).toBeInTheDocument();
		expect(add()).toHaveFocus();
	});

	test('shows the empty state it is given', () => {
		render(
			<Contacts empty={<p>Sin contactos registrados</p>} initial={[]} />,
		);

		expect(
			screen.getByText('Sin contactos registrados'),
		).toBeInTheDocument();
	});

	test('keeps its minimum: the «Quitar» of its rows disabled', () => {
		render(<Contacts initial={[ANA]} min={1} />);

		expect(
			screen.getByRole('button', { name: REMOVE_FIRST }),
		).toBeDisabled();
	});

	test('stops adding at its maximum and says why', () => {
		render(<Contacts max={2} />);

		expect(add()).toBeDisabled();
		expect(add()).toHaveAccessibleDescription('Máximo 2');
	});

	test('asks before removing, and keeps the item when the answer is no', async () => {
		const onValueChange = vi.fn();

		render(
			withProvider(
				<Contacts confirmRemove onValueChange={onValueChange} />,
			),
		);

		await userEvent.click(
			screen.getByRole('button', { name: REMOVE_FIRST }),
		);

		const question = await screen.findByRole('alertdialog', {
			name: '¿Quitar Contacto 1?',
		});

		await userEvent.click(
			within(question).getByRole('button', { name: 'Cancelar' }),
		);

		expect(onValueChange).not.toHaveBeenCalled();

		await userEvent.click(
			screen.getByRole('button', { name: REMOVE_FIRST }),
		);
		await userEvent.click(
			within(
				await screen.findByRole('alertdialog', {
					name: '¿Quitar Contacto 1?',
				}),
			).getByRole('button', { name: 'Quitar' }),
		);

		await vi.waitFor(() =>
			expect(onValueChange).toHaveBeenCalledExactlyOnceWith([LUIS]),
		);
	});

	test('leaves the focus on the row that took its place once the question closes', async () => {
		render(withProvider(<Contacts confirmRemove />));

		await userEvent.click(
			screen.getByRole('button', { name: REMOVE_FIRST }),
		);
		await userEvent.click(
			within(
				await screen.findByRole('alertdialog', {
					name: '¿Quitar Contacto 1?',
				}),
			).getByRole('button', { name: 'Quitar' }),
		);

		await vi.waitFor(() => expect(row('Contacto 1')).toHaveFocus());
	});

	test('asks only for the items it says yes for', async () => {
		const onValueChange = vi.fn();

		render(
			withProvider(
				<Contacts
					confirmRemove={(contact) => contact.name !== ''}
					initial={[ANA, { id: 'empty', name: '' }]}
					onValueChange={onValueChange}
				/>,
			),
		);

		await userEvent.click(
			screen.getByRole('button', { name: 'Quitar Contacto 2' }),
		);

		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([ANA]);
	});

	test('has no buttons to move its rows unless it is reorderable', () => {
		render(<Contacts />);

		expect(
			screen.queryByRole('button', { name: 'Subir Contacto 2' }),
		).not.toBeInTheDocument();
		expect(screen.queryByRole('status')).not.toBeInTheDocument();
	});

	test('gives each row its «Subir» and «Bajar», disabled at the ends', () => {
		render(<Contacts initial={[ANA, LUIS, SOFIA]} reorderable />);

		expect(
			within(row('Contacto 1')).getByRole('button', {
				name: 'Subir Contacto 1',
			}),
		).toBeDisabled();
		expect(
			screen.getByRole('button', { name: 'Bajar Contacto 1' }),
		).toBeEnabled();
		expect(
			screen.getByRole('button', { name: 'Subir Contacto 2' }),
		).toBeEnabled();
		expect(
			screen.getByRole('button', { name: 'Bajar Contacto 3' }),
		).toBeDisabled();
	});

	test('moves a row up: the items in their new order, the focus on the same button, its place said', async () => {
		const onValueChange = vi.fn();

		render(
			<Contacts
				initial={[ANA, LUIS, SOFIA]}
				onValueChange={onValueChange}
				reorderable
			/>,
		);

		await userEvent.click(
			screen.getByRole('button', { name: 'Subir Contacto 3' }),
		);

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([
			ANA,
			SOFIA,
			LUIS,
		]);
		expect(
			screen.getByRole('textbox', { name: 'Nombre de Contacto 2' }),
		).toHaveValue('Sofía Díaz');
		expect(
			screen.getByRole('button', { name: 'Subir Contacto 2' }),
		).toHaveFocus();
		expect(screen.getByRole('status')).toHaveTextContent(
			'Contacto 3 pasó al lugar 2 de 3',
		);
	});

	test('moves a row down with the keyboard, and to the other button once it reaches the end', async () => {
		const onValueChange = vi.fn();

		render(<Contacts onValueChange={onValueChange} reorderable />);

		screen.getByRole('button', { name: 'Bajar Contacto 1' }).focus();
		await userEvent.keyboard('{Enter}');

		expect(onValueChange).toHaveBeenCalledExactlyOnceWith([LUIS, ANA]);
		expect(
			screen.getByRole('textbox', { name: 'Nombre de Contacto 2' }),
		).toHaveValue('Ana Rojas');
		expect(
			screen.getByRole('button', { name: 'Subir Contacto 2' }),
		).toHaveFocus();
		expect(screen.getByRole('status')).toHaveTextContent(
			'Contacto 1 pasó al lugar 2 de 2',
		);
	});

	test('says a move with the words given', async () => {
		render(
			<Contacts
				labels={{
					item: (position) => `Testigo ${position}`,
					moved: (label, position) => `${label} → ${position}`,
					moveDown: (label) => `Mover ${label} abajo`,
					moveUp: (label) => `Mover ${label} arriba`,
				}}
				reorderable
			/>,
		);

		expect(
			screen.getByRole('button', { name: 'Mover Testigo 1 abajo' }),
		).toBeEnabled();

		await userEvent.click(
			screen.getByRole('button', { name: 'Mover Testigo 2 arriba' }),
		);

		expect(screen.getByRole('status')).toHaveTextContent('Testigo 2 → 1');
	});

	test('passes its class and the native props to its root', () => {
		render(<Contacts className='extra' data-testid='contacts' />);

		expect(screen.getByTestId('contacts')).toHaveClass('extra');
	});
});
