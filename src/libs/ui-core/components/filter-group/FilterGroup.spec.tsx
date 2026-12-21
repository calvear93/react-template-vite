import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockResizeObserver } from '../../__mocks__/resize-observer.mock.ts';
import { Field } from '../field/Field.tsx';
import { FilterBar, type FilterBarProps } from '../filter-bar/FilterBar.tsx';
import { Input } from '../input/Input.tsx';
import { FilterGroup } from './FilterGroup.tsx';

const Bar = (props: Partial<FilterBarProps>) => (
	<FilterBar aria-label='Filters' onSubmit={vi.fn()} {...props}>
		<FilterGroup title='Day and place'>
			<Field label='Date'>
				<Input name='date' />
			</Field>
		</FilterGroup>
		<FilterGroup>
			<Field label='Search'>
				<Input name='q' />
			</Field>
		</FilterGroup>
	</FilterBar>
);

const COLUMNS = 'data-columns';

const setWidth = (width: number) =>
	vi
		.spyOn(HTMLFormElement.prototype, 'getBoundingClientRect')
		.mockReturnValue({ left: 0, right: width, width } as DOMRect);

const bar = () => screen.getByRole('search', { name: 'Filters' });

describe(FilterGroup, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('names the filters that go together with its title', () => {
		render(<Bar />);

		expect(
			within(
				screen.getByRole('group', { name: 'Day and place' }),
			).getByRole('textbox', { name: 'Date' }),
		).toBeInTheDocument();
	});

	test('is no group for assistive technology without a name', () => {
		render(<Bar />);

		expect(screen.getAllByRole('group')).toHaveLength(1);
		expect(
			screen.getByRole('textbox', { name: 'Search' }),
		).toBeInTheDocument();
	});

	test('takes a name without a title', () => {
		render(
			<FilterGroup aria-label='Patient'>
				<Input aria-label='RUT' />
			</FilterGroup>,
		);

		expect(screen.getByRole('group', { name: 'Patient' })).toHaveAttribute(
			'data-filter-group',
			'ghost',
		);
	});

	test('sends its fields with the bar', () => {
		const handleSubmit = vi.fn();

		render(<Bar onSubmit={handleSubmit} />);
		act(() => (bar() as HTMLFormElement).requestSubmit());

		expect([
			...(handleSubmit.mock.calls[0]?.[0] as FormData).keys(),
		]).toStrictEqual(['date', 'q']);
	});

	test.each([
		[500, '1'],
		[800, '3'],
		[1200, '6'],
	])('gives a bar of %i px %s columns', (width, columns) => {
		setWidth(width);
		render(<Bar />);

		expect(bar()).toHaveAttribute(COLUMNS, columns);
	});

	test('follows the width of the bar', () => {
		const sizes = mockResizeObserver();
		const width = setWidth(1200);

		render(<Bar />);
		width.mockReturnValue({ left: 0, right: 600, width: 600 } as DOMRect);
		act(() => sizes.resize());

		expect(bar()).toHaveAttribute(COLUMNS, '3');

		// folded: one under the other, in the drawer
		width.mockReturnValue({ left: 0, right: 300, width: 300 } as DOMRect);
		act(() => sizes.resize());

		expect(bar()).not.toHaveAttribute(COLUMNS);
	});

	test('says that the groups are boxes', () => {
		const { rerender } = render(<Bar />);

		expect(bar()).not.toHaveAttribute('data-groups');

		rerender(<Bar groupVariant='box' />);

		expect(bar()).toHaveAttribute('data-groups', 'box');
	});

	test('leaves a bar without groups, or in a row, as it is', () => {
		setWidth(1200);

		const { rerender } = render(<Bar layout='row' />);

		expect(bar()).not.toHaveAttribute(COLUMNS);

		rerender(
			<FilterBar aria-label='Filters' onSubmit={vi.fn()}>
				<Input aria-label='Search' />
			</FilterBar>,
		);

		expect(bar()).not.toHaveAttribute(COLUMNS);
	});
});
