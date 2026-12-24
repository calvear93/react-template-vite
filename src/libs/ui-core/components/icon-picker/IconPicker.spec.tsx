import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { IconPicker, type IconPickerProps } from './IconPicker.tsx';

const renderPicker = (props: Partial<IconPickerProps> = {}) => {
	const onValueChange = vi.fn<IconPickerProps['onValueChange']>();

	const Host = () => {
		const [value, setValue] = useState<IconPickerProps['value']>('syringe');

		return (
			<IconPicker
				aria-label='Icon'
				onValueChange={(next) => {
					onValueChange(next);
					setValue(next);
				}}
				value={value}
				{...props}
			/>
		);
	};

	render(<Host />);

	return onValueChange;
};

const search = () => screen.getByRole('searchbox', { name: 'Search icon' });
const icon = (name: string) => screen.getByRole('button', { name });

/** Four to a row, as the layout would place them. */
const mockRows = () =>
	vi
		.spyOn(HTMLElement.prototype, 'offsetTop', 'get')
		.mockImplementation(function offsetTop(this: HTMLElement) {
			return (
				Math.trunc(screen.getAllByRole('button').indexOf(this) / 4) * 40
			);
		});

describe(IconPicker, () => {
	// hooks
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	// tests
	test('marks the icon chosen, and tells another', async () => {
		const told = renderPicker();

		expect(icon('Syringe')).toHaveAttribute('aria-pressed', 'true');

		await userEvent.click(icon('Heart rate'));

		expect(told).toHaveBeenCalledExactlyOnceWith('health');
		expect(icon('Heart rate')).toHaveAttribute('aria-pressed', 'true');
		expect(icon('Syringe')).toHaveAttribute('aria-pressed', 'false');
	});

	test('finds by what is typed, and says when nothing matches', async () => {
		renderPicker();

		await userEvent.type(search(), 'syringe');

		expect(screen.getAllByRole('button')).toStrictEqual([icon('Syringe')]);

		await userEvent.type(search(), 'zzz');

		expect(screen.queryByRole('button')).not.toBeInTheDocument();
		expect(screen.getByRole('status')).toHaveTextContent('No icon matches');
	});

	test('shows one category alone', async () => {
		renderPicker();

		await userEvent.selectOptions(
			screen.getByRole('combobox', { name: 'Category' }),
			'Office',
		);

		expect(icon('Folder')).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: 'Syringe' }),
		).not.toBeInTheDocument();
	});

	test('is one stop of Tab, and the arrows move by row and by column', async () => {
		mockRows();
		renderPicker({ value: 'health' });

		const icons = screen.getAllByRole('button');

		expect(icons.filter(({ tabIndex }) => tabIndex === 0)).toStrictEqual([
			icon('Heart rate'),
		]);

		icon('Heart rate').focus();
		await userEvent.keyboard('{ArrowRight}{ArrowDown}');

		expect(icons[5]).toHaveFocus();

		await userEvent.keyboard('{ArrowUp}{ArrowLeft}');

		expect(icons[0]).toHaveFocus();
	});

	test('stays at an end, and Home and End go to them', async () => {
		mockRows();
		renderPicker({ value: 'health' });

		const icons = screen.getAllByRole('button');

		icons[0].focus();
		await userEvent.keyboard('{ArrowUp}');

		expect(icons[0]).toHaveFocus();

		await userEvent.keyboard('{End}');

		expect(icons.at(-1)).toHaveFocus();

		await userEvent.keyboard('{Home}');

		expect(icons[0]).toHaveFocus();
	});

	test('offers the automatic one first, until something is searched', async () => {
		const told = renderPicker({ automatic: 'Automatic' });
		const group = within(screen.getByRole('group', { name: 'Icon' }));

		expect(group.getAllByRole('button')[0]).toBe(icon('Automatic'));

		await userEvent.click(icon('Automatic'));

		expect(told).toHaveBeenCalledExactlyOnceWith('');

		await userEvent.type(search(), 'a');

		expect(
			screen.queryByRole('button', { name: 'Automatic' }),
		).not.toBeInTheDocument();
	});
});
