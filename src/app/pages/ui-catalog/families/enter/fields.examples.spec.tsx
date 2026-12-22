import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	DomainFieldsExample,
	FieldExample,
	FieldGroupsExample,
	InputAmountExample,
	LabelExample,
	NumberInputExample,
	PasswordInputExample,
	PinInputExample,
	SelectExample,
	SizesExample,
	TagsInputExample,
} from './fields.examples.tsx';

const DOMAIN_FIELDS = 'Domain fields: InputPhone and InputRut';

describe('fields examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<FieldExample />
				<LabelExample />
				<SizesExample />
				<SelectExample />
				<InputAmountExample />
				<NumberInputExample />
				<TagsInputExample />
				<PinInputExample />
				<DomainFieldsExample />
				<FieldGroupsExample />
				<PasswordInputExample />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('clears the error of a field once its value is right', async () => {
		const email = screen.getByRole('textbox', { name: 'Contact email' });

		expect(email).toBeInvalid();

		await userEvent.type(email, 'example.com');

		expect(email).toBeValid();
	});

	test('tells the status and the value of the RUT as it is typed', async () => {
		const domain = within(
			screen.getByRole('region', { name: DOMAIN_FIELDS }),
		);
		const rut = domain.getByRole('textbox', { name: /^Chilean ID/u });

		await userEvent.type(rut, '12345');

		expect(domain.getByText('incomplete')).toBeInTheDocument();

		await userEvent.type(rut, '6785');

		expect(domain.getByText('valid')).toBeInTheDocument();
		expect(rut).toHaveAccessibleDescription('Value: 12.345.678-5');
	});

	test('shows the prefix of a phone, which is told with the field and never typed', async () => {
		const domain = within(
			screen.getByRole('region', { name: DOMAIN_FIELDS }),
		);
		const mobile = domain.getByRole('textbox', { name: 'Mobile' });

		await userEvent.type(mobile, '4155550132');

		expect(mobile).toHaveValue('4155550132');
		expect(mobile).toHaveAttribute('maxlength', '10');
		expect(mobile).toHaveAccessibleDescription(
			'+1 10 digits, without the +1',
		);
	});

	test('writes the limits of an amount in the currency of the app', () => {
		expect(
			screen.getByRole('textbox', { name: 'Annual income' }),
		).toHaveAccessibleDescription('Between $1,000.00 and $5,000,000.00');
	});

	test('groups the cities of the select and writes the amount with its separators', async () => {
		const example = within(
			screen.getByRole('region', {
				name: 'Select with groups and InputAmount',
			}),
		);
		const amount = example.getByRole('textbox', { name: 'Annual income' });

		expect(
			within(
				example.getByRole('combobox', { name: 'City' }),
			).getAllByRole('group'),
		).toHaveLength(2);

		await userEvent.type(amount, '500');
		await userEvent.tab();

		expect(amount).toHaveValue('500');
		expect(amount).toBeInvalid();

		await userEvent.type(amount, '000');

		expect(amount).toHaveValue('500,000');
		expect(amount).toBeValid();
	});

	test('shows a password and says so on its button', async () => {
		const example = within(
			screen.getByRole('region', { name: 'PasswordInput' }),
		);
		const [toggle] = example.getAllByRole('button', {
			name: 'Show password',
		});

		await userEvent.click(toggle);

		expect(example.getByLabelText(/^Password/u)).toHaveAttribute(
			'type',
			'text',
		);
		expect(toggle).toHaveAttribute('aria-pressed', 'true');
	});

	test('gives a group of options the label, the hint and the error of its Field', async () => {
		const kinds = screen.getByRole('radiogroup', {
			name: 'Kind of visit',
		});

		expect(kinds).toHaveAttribute('aria-invalid', 'true');
		expect(kinds).toBeRequired();
		expect(kinds).toHaveAccessibleDescription(
			'It can be changed later Choose a kind of visit',
		);

		await userEvent.click(
			within(kinds).getByRole('radio', { name: 'Scheduled' }),
		);

		expect(kinds).not.toHaveAttribute('aria-invalid');
	});

	test('empties a search with one press, the focus back in it', async () => {
		const search = screen.getByRole('searchbox', {
			name: 'Search a report',
		});
		const example = within(
			screen.getByRole('region', { name: 'Field and Input' }),
		);

		expect(
			example.queryByRole('button', { name: 'Clear' }),
		).not.toBeInTheDocument();

		await userEvent.type(search, 'sprain');
		await userEvent.click(example.getByRole('button', { name: 'Clear' }));

		expect(search).toHaveValue('');
		expect(search).toHaveFocus();
	});
});
