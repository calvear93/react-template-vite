import { createRouter, Link, useNavigate } from '#libs/router';
import { UiProvider } from '#libs/ui-core';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import { useUnsavedChangesGuard } from './use-unsaved-changes-guard.hook.ts';

const QUESTION = 'Discard the changes?';

const Editor = () => {
	const [name, setName] = useState('Anna');
	const navigate = useNavigate();
	const { isBlocked } = useUnsavedChangesGuard(name !== 'Anna');

	return (
		<>
			<h1>Edit worker</h1>
			<input
				aria-label='Name'
				onChange={(event) => setName(event.target.value)}
				value={name}
			/>
			<Link to='/orders'>Orders</Link>
			<Link to='/edit?tab=contact'>Contact</Link>
			<button onClick={() => void navigate(-1)} type='button'>
				Back
			</button>
			<output>{isBlocked ? 'en espera' : 'free'}</output>
		</>
	);
};

const renderEditor = () => {
	const Router = createRouter({
		options: { initialEntries: ['/', '/edit'], initialIndex: 1 },
		type: 'memory',
		routes: [
			{ Component: () => <h1>Home</h1> },
			{ Component: Editor, path: 'edit' },
			{ path: 'orders', Component: () => <h1>Orders</h1> },
		],
	});

	render(
		<UiProvider>
			<Router />
		</UiProvider>,
	);
};

const type = () =>
	userEvent.type(screen.getByRole('textbox', { name: 'Name' }), ' Mary');
const follow = (name: string) =>
	userEvent.click(screen.getByRole('link', { name }));
const answer = async (name: string) => {
	await screen.findByRole('alertdialog', { name: QUESTION });
	await userEvent.click(screen.getByRole('button', { name }));
};

describe(useUnsavedChangesGuard, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('lets a clean page be left without a question', async () => {
		renderEditor();

		await follow('Orders');

		await expect(
			screen.findByRole('heading', { name: 'Orders' }),
		).resolves.toBeInTheDocument();
		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
	});

	test('holds the navigation of a page with changes and stays when the answer is to keep editing', async () => {
		renderEditor();

		await type();
		await follow('Orders');

		await expect(
			screen.findByRole('alertdialog', { name: QUESTION }),
		).resolves.toBeInTheDocument();
		expect(screen.getByRole('status')).toHaveTextContent('en espera');

		await answer('Keep editing');

		await expect(screen.findByText('free')).resolves.toBeInTheDocument();
		expect(
			screen.getByRole('heading', { name: 'Edit worker' }),
		).toBeInTheDocument();
		expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
			'Anna Mary',
		);
	});

	test('goes on to the page asked for when the changes are dropped', async () => {
		renderEditor();

		await type();
		await follow('Orders');
		await answer('Discard changes');

		await expect(
			screen.findByRole('heading', { name: 'Orders' }),
		).resolves.toBeInTheDocument();
	});

	test('holds the back button too', async () => {
		renderEditor();

		await type();
		await userEvent.click(screen.getByRole('button', { name: 'Back' }));
		await answer('Discard changes');

		await expect(
			screen.findByRole('heading', { name: 'Home' }),
		).resolves.toBeInTheDocument();
	});

	test('never holds a change of the query of the same page', async () => {
		renderEditor();

		await type();
		await follow('Contact');

		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
		expect(screen.getByRole('status')).toHaveTextContent('free');
		expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
			'Anna Mary',
		);
	});
});
