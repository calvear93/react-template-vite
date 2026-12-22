import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
	BadgesExample,
	ComboboxExample,
	PeoplePickerExample,
	SelectsExample,
	TreeSelectExample,
} from './lists.examples.tsx';

const IN_CHARGE = /^Person in charge/u;

describe('lists examples', () => {
	// hooks

	beforeEach(() => {
		render(
			<>
				<ComboboxExample />
				<PeoplePickerExample />
				<SelectsExample />
				<BadgesExample />
				<TreeSelectExample />
			</>,
		);
	});

	afterEach(cleanup);

	// tests

	test('finds a city, accents aside, and tells its code', async () => {
		const combobox = within(
			screen.getByRole('region', { name: 'Combobox' }),
		);

		await userEvent.type(
			combobox.getByRole('combobox', { name: 'City' }),
			'zur',
		);
		await userEvent.click(await combobox.findByRole('option'));

		expect(combobox.getByRole('status')).toHaveTextContent(
			'City code: EU-ZRH',
		);
	});

	test('keeps the person in charge', async () => {
		const people = within(
			screen.getByRole('region', { name: 'PeoplePicker' }),
		);

		await userEvent.type(
			people.getByRole('combobox', { name: IN_CHARGE }),
			'anna.schmidt',
		);
		await userEvent.click(await people.findByRole('option'));

		expect(people.getByRole('status')).toHaveTextContent(
			'In charge: anna.schmidt@example.com',
		);
	});

	test('shows the detail of a person next to their name and email', async () => {
		const people = within(
			screen.getByRole('region', { name: 'PeoplePicker' }),
		);

		await userEvent.type(
			people.getByRole('combobox', { name: IN_CHARGE }),
			'novak',
		);

		await expect(people.findByRole('option')).resolves.toHaveTextContent(
			/Novak, Peter.*peter\.novak@example\.org.*Contractor/u,
		);
	});

	test('says when the search of people fails', async () => {
		const people = within(
			screen.getByRole('region', { name: 'PeoplePicker' }),
		);
		await userEvent.type(
			people.getByRole('combobox', { name: IN_CHARGE }),
			'error',
		);

		await expect(
			people.findByText('The search failed. Try again.'),
		).resolves.toBeInTheDocument();
	});

	test('adds people to the team, once each, and takes them away', async () => {
		const people = within(
			screen.getByRole('region', { name: 'PeoplePicker' }),
		);
		const box = people.getByRole('combobox', { name: 'Add to the team' });
		const team = within(people.getByRole('list', { name: 'Team' }));

		await userEvent.type(box, 'sofia');
		await userEvent.click(await people.findByRole('option'));
		await userEvent.type(box, 'sofia');
		await userEvent.click(await people.findByRole('option'));

		expect(team.getAllByRole('listitem')).toHaveLength(1);
		expect(box).toHaveValue('');

		await userEvent.click(
			team.getByRole('button', { name: 'Remove Sofia Rossi' }),
		);

		expect(team.queryByRole('listitem')).not.toBeInTheDocument();
	});

	test('picks a city by searching it, and takes it away', async () => {
		const example = within(
			screen.getByRole('region', { name: 'SearchSelect' }),
		);
		const city = example.getByRole('combobox', { name: 'City' });

		await userEvent.click(city);
		await userEvent.keyboard('malmo{Enter}');

		expect(city).toHaveTextContent('Malmö');
		expect(
			example.getByText('Code of the city: EU-MMA'),
		).toBeInTheDocument();

		await userEvent.click(
			example.getByRole('button', { name: 'Clear the selection' }),
		);

		expect(example.getByText('No city chosen')).toBeInTheDocument();
	});

	test('picks several cities and says how many', async () => {
		const example = within(
			screen.getByRole('region', { name: 'MultiSelect' }),
		);
		const cities = example.getByRole('combobox', { name: 'Cities' });

		expect(
			example.getByRole('combobox', { name: 'Statuses' }),
		).toHaveTextContent('Open, In review2');

		await userEvent.click(cities);
		await userEvent.click(example.getByRole('option', { name: 'Zürich' }));
		await userEvent.click(example.getByRole('option', { name: 'Tokyo' }));

		expect(example.getByText('Cities chosen: 2')).toBeInTheDocument();
		expect(cities).toHaveTextContent('Zürich, Tokyo2');
	});

	test('says closed only the codes of the compact fields, the labels in their tooltip', () => {
		const example = within(
			screen.getByRole('region', {
				name: 'Select and MultiSelect: badges and compact',
			}),
		);
		const offices = example.getByRole('combobox', { name: 'Offices' });
		const many = example.getByRole('combobox', { name: 'Offices (many)' });

		expect(example.getByRole('combobox', { name: 'Role' })).toHaveValue(
			'admin',
		);
		expect(offices).toHaveAttribute(
			'title',
			'NYC · New York, LON · London',
		);
		expect(
			within(many)
				.queryAllByText(
					(_, node) => node?.getAttribute('aria-hidden') === 'true',
				)
				.map((badge) => badge.textContent),
		).toStrictEqual(['NYC', 'SFO', 'SAN', '+2']);
	});
});
