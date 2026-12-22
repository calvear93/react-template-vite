import {
	Button,
	DropdownMenu,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuSeparator,
	toast,
} from '#libs/ui-core';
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
