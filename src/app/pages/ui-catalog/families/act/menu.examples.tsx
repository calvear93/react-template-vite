import {
	Button,
	type ContextMenuItem,
	DropdownMenu,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuSeparator,
	showContextMenu,
	toast,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

export const DropdownMenuExample = () => (
	<Example
		note='Secondary actions behind a button. The arrows move through the items, Escape closes and gives the focus back; a disabled item stays in sight.'
		title='DropdownMenu'
	>
		<DropdownMenu label='Actions' variant='outlined'>
			<DropdownMenuItem icon='edit' onSelect={() => toast('Edit record')}>
				Edit
			</DropdownMenuItem>
			<DropdownMenuItem icon='copy' onSelect={() => toast('Duplicated')}>
				Duplicate
			</DropdownMenuItem>
			<DropdownMenuItem disabled icon='send'>
				Send to review
			</DropdownMenuItem>
			<DropdownMenuSeparator />
			<DropdownMenuItem
				icon='trash'
				onSelect={() => toast('Access removed', { tone: 'warning' })}
				tone='danger'
			>
				Remove access
			</DropdownMenuItem>
		</DropdownMenu>

		<DropdownMenu icon='more' label='More actions of the record'>
			<DropdownMenuItem href='/ui/foundations' icon='arrow-right'>
				Go to Foundations
			</DropdownMenuItem>
			<DropdownMenuItem
				href='https://example.com'
				icon='external-link'
				rel='noreferrer'
				target='_blank'
			>
				Example site
			</DropdownMenuItem>
		</DropdownMenu>

		<DropdownMenu
			align='end'
			header={
				<>
					<strong>Anna Schmidt</strong>
					<br />
					anna.schmidt@example.com
				</>
			}
			label='Account of Anna Schmidt'
			renderTrigger={(props) => (
				<Button {...props} iconEnd='chevron-down' variant='filled'>
					Anna Schmidt
				</Button>
			)}
		>
			<DropdownMenuGroup label='Preferences'>
				<DropdownMenuItem icon='settings'>Settings</DropdownMenuItem>
				<DropdownMenuItem icon='help'>Help</DropdownMenuItem>
			</DropdownMenuGroup>
			<DropdownMenuSeparator />
			<DropdownMenuItem icon='logout' tone='danger'>
				Sign out
			</DropdownMenuItem>
		</DropdownMenu>
	</Example>
);

export const MoreItemsExample = () => {
	const [isComplete, setIsComplete] = useState(false);

	return (
		<Example
			note='keepsOpen: choosing the item does not close the menu, because it shows more of the menu itself. The focus stays where it was.'
			title='DropdownMenu: show more'
		>
			<DropdownMenu label='Branches' variant='outlined'>
				<DropdownMenuItem onSelect={() => toast('Berlin')}>
					Berlin
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => toast('Lyon')}>
					Lyon
				</DropdownMenuItem>
				{isComplete && (
					<DropdownMenuItem onSelect={() => toast('Porto')}>
						Porto
					</DropdownMenuItem>
				)}
				<DropdownMenuSeparator />
				<DropdownMenuItem
					icon={isComplete ? 'chevron-up' : 'chevron-down'}
					keepsOpen
					onSelect={() => setIsComplete((value) => !value)}
				>
					{isComplete ? 'Show less' : 'Show more'}
				</DropdownMenuItem>
			</DropdownMenu>
		</Example>
	);
};

const BED_MENU: readonly ContextMenuItem[] = [
	{
		id: 'assign',
		hint: 'Ctrl+A',
		icon: 'user-check',
		label: 'Assign patient',
		onSelect: () => toast('Patient assigned'),
	},
	{ id: 'move', disabled: true, icon: 'arrow-right', label: 'Move' },
	{
		label: 'Status',
		type: 'group',
		items: [
			{ id: 'free', checked: true, label: 'Free' },
			{ id: 'cleaning', checked: false, label: 'Being cleaned' },
		],
	},
	{ type: 'separator' },
	{
		id: 'block',
		icon: 'lock',
		label: 'Block bed',
		tone: 'danger',
		onSelect: () => toast('Bed blocked', { tone: 'warning' }),
	},
];

export const ContextMenuExample = () => (
	<Example
		note='The menu of a right click: showContextMenu() opens it at the pointer, or under the element when a key asked for it. It is a shortcut: what it offers must also be in a control in sight.'
		title='ContextMenu'
	>
		<Button
			icon='bed-single'
			onClick={(event) =>
				showContextMenu(event.currentTarget, BED_MENU, {
					label: 'Actions of bed 204',
				})
			}
			onContextMenu={(event) =>
				showContextMenu(event, BED_MENU, {
					label: 'Actions of bed 204',
				})
			}
			variant='outlined'
		>
			Bed 204
		</Button>
	</Example>
);
