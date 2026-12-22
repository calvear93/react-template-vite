import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { TreeExample } from './tree.examples.tsx';

describe(TreeExample, () => {
	// hooks
	beforeEach(() => {
		render(<TreeExample />);
	});

	afterEach(cleanup);

	// tests
	test('starts with the code chosen, its branch open', () => {
		const tree = within(
			screen.getByRole('tree', { name: 'ICD-10 chapters' }),
		);

		expect(
			tree.getByRole('treeitem', { selected: true }),
		).toHaveTextContent('S33');
	});
});
