import {
	Button,
	Input,
	ShortcutsDialog,
	startTour,
	toast,
	type Tutorial,
	TutorialsDialog,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

/** Two tutorials over the example itself. */
const TUTORIALS: readonly Tutorial[] = [
	{
		id: 'catalog-search',
		description: 'Search for an order and open it.',
		icon: 'search',
		title: 'Find an order',
		steps: [
			{
				icon: 'training',
				text: 'A tutorial lights **one part at a time** and waits for you to try it. Leave whenever you like with [[Esc]].',
				title: 'How it works',
			},
			{
				do: 'type',
				icon: 'search',
				target: 'catalog-search',
				text: 'Type the **number** of an order.',
				title: 'The search',
			},
			{
				do: 'click',
				icon: 'document',
				target: 'catalog-open',
				text: 'Open it with this button.',
				title: 'The order',
			},
		],
	},
	{
		id: 'catalog-menu',
		description: 'How to get to each page.',
		icon: 'menu',
		title: 'Move around the application',
		steps: [
			{
				side: 'right',
				target: 'side-menu',
				text: 'Each link leads to a page.',
				title: 'The menu',
			},
		],
	},
];

/** The tutorials of the example stay in this page: they go nowhere. */
const HERE = { current: () => '/', go: () => undefined };

export const TutorialsDialogExample = () => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<Example
			note='A tutorial over the page itself: it lights one part at a time (the one with its name in data-tour), explains it or asks to use it, and goes on by itself. The tutorials are data, one JSON file per application; the window remembers which ones were done and where each one was left. startTour() starts one without the window.'
			title='TutorialsDialog'
		>
			<Button icon='training' onClick={() => setIsOpen(true)}>
				Start a tutorial
			</Button>
			<Button
				onClick={() =>
					void startTour({ ...HERE, steps: TUTORIALS[0].steps })
				}
				variant='outlined'
			>
				Start one directly
			</Button>
			<div data-tour='catalog-search'>
				<Input aria-label='Order number' placeholder='PO-1024' />
			</div>
			<Button
				data-tour='catalog-open'
				icon='document'
				onClick={() => toast('Order opened (example)')}
				variant='outlined'
			>
				Open the order
			</Button>
			<TutorialsDialog
				{...HERE}
				load={() => Promise.resolve({ tutorials: TUTORIALS })}
				onOpenChange={setIsOpen}
				open={isOpen}
				storageKey='ui.tutorials:catalog'
			/>
		</Example>
	);
};

export const ShortcutsDialogExample = () => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<Example
			note='The shortcuts of the application: those of the menu (AppShell with shortcuts: Alt + 1 to 9, each number in sight while Alt is held) and its own. The key «?» opens the list.'
			title='ShortcutsDialog'
		>
			<Button
				icon='list'
				onClick={() => setIsOpen(true)}
				variant='outlined'
			>
				See the shortcuts
			</Button>
			<ShortcutsDialog
				items={[{ keys: ['mod', 'K'], label: 'Search' }]}
				menu={[
					{
						items: [
							{ href: '/ui/a', label: 'Home' },
							{ href: '/ui/b', label: 'Orders' },
						],
					},
				]}
				onOpenChange={setIsOpen}
				open={isOpen}
			/>
		</Example>
	);
};
