import { Button, CommandPalette, Kbd, toast } from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

export const PaletteExample = () => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<Example
			note='A search over the pages and actions of the app; Ctrl + K (⌘ K on Apple) opens it from anywhere. Enter goes to the page or runs the action; Esc closes it. Mounted once, in the layout.'
			title='CommandPalette'
		>
			<Button
				icon='search'
				onClick={() => setIsOpen(true)}
				variant='outlined'
			>
				Search
			</Button>
			<Kbd keys={['mod', 'K']} />
			<CommandPalette
				actions={[
					{
						id: 'home',
						group: 'Pages',
						href: '/',
						icon: 'home',
						keywords: ['start', 'dashboard'],
						label: 'Home',
					},
					{
						id: 'detail',
						group: 'Pages',
						href: '/detail',
						icon: 'document',
						label: 'Detail',
					},
					{
						id: 'ui',
						description: 'Every component of the kit',
						group: 'Pages',
						href: '/ui',
						icon: 'list',
						label: 'UI catalog',
					},
					{
						id: 'new',
						group: 'Actions',
						icon: 'plus',
						label: 'New report',
						onSelect: () =>
							toast('New report', { tone: 'success' }),
					},
					{
						id: 'export',
						disabled: true,
						group: 'Actions',
						icon: 'download',
						label: 'Export (no permission)',
					},
				]}
				// the shortcut is the one of the palette of the catalog
				hotkey={false}
				onOpenChange={setIsOpen}
				open={isOpen}
			/>
		</Example>
	);
};
