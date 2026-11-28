import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test } from 'vitest';
import { TagsInput } from './TagsInput.tsx';

const box = () => screen.getByRole('textbox', { name: 'Keywords' });

describe('TagsInput in English', () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('says in the language what went in and out, and names its buttons', async () => {
		render(<TagsInput aria-label='Keywords' />);

		await userEvent.type(box(), 'one,two,');

		expect(screen.getByRole('status')).toHaveTextContent('Added: two');

		await userEvent.click(
			screen.getByRole('button', { name: 'Remove one' }),
		);

		expect(screen.getByRole('status')).toHaveTextContent('Removed: one');
	});

	test('says a pasted list as the language joins one, and refuses in the language', async () => {
		render(
			<TagsInput
				aria-label='Keywords'
				defaultValue={['one']}
				maxTags={3}
			/>,
		);

		await userEvent.click(box());
		await userEvent.paste('two, three');

		expect(screen.getByRole('status')).toHaveTextContent(
			'Added: two and three',
		);

		await userEvent.type(box(), 'four{Enter}');

		expect(box()).toHaveAccessibleDescription('At most 3 items');

		await userEvent.clear(box());
		await userEvent.type(box(), 'one{Enter}');

		expect(box()).toHaveAccessibleDescription(
			'“one” is already in the list',
		);
	});
});
