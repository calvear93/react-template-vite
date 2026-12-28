import {
	Button,
	ButtonGroup,
	CopyButton,
	IconButton,
	InfoNote,
	PermissionGate,
	PermissionProvider,
	SegmentedControl,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';
import styles from './buttons.examples.module.css';

type Role = 'reader' | 'supervisor';

/** What each role of the example may do. */
const GRANTS: Record<Role, readonly string[]> = {
	reader: ['reports.read'],
	supervisor: ['reports.read', 'reports.approve'],
};

export const ButtonVariantsExample = () => (
	<Example
		note='A single main action (solid) per area. outlined or filled for the secondary ones, ghost for the way out, destructive for what removes, ghost-destructive for the same among other actions: red only when it is about to act.'
		title='Button: variants'
	>
		<Button>Save changes</Button>
		<Button variant='filled'>Add person</Button>
		<Button variant='outlined'>Export</Button>
		<Button variant='ghost'>Cancel</Button>
		<Button variant='destructive'>Remove access</Button>
		<Button variant='ghost-destructive'>Disable</Button>
		<Button variant='link'>View details</Button>
	</Example>
);

export const ButtonSizesExample = () => (
	<Example
		note='The icon goes with the text; alone (iconOnly), the content becomes its accessible name and its tooltip.'
		title='Button: sizes and icons'
	>
		<Button size='sm'>Small</Button>
		<Button>Medium</Button>
		<Button size='lg'>Large</Button>
		<Button icon='download' variant='outlined'>
			Download
		</Button>
		<Button iconEnd='arrow-right' variant='filled'>
			Continue
		</Button>
		<Button icon='edit' iconOnly variant='ghost'>
			Edit record
		</Button>
		<Button icon='trash' iconOnly variant='destructive'>
			Remove record
		</Button>
	</Example>
);

export const IconButtonExample = () => (
	<Example
		note='The actions of a row or of a toolbar: only the icon, its name in the tooltip of the kit (on hover and on focus) and for screen readers.'
		title='IconButton'
	>
		<IconButton icon='edit'>Edit record</IconButton>
		<IconButton icon='eye'>View record</IconButton>
		<IconButton icon='trash' variant='ghost-destructive'>
			Delete record
		</IconButton>
		<IconButton href='/ui/foundations' icon='arrow-right' side='right'>
			Go to Foundations
		</IconButton>
	</Example>
);

export const CopyButtonExample = () => (
	<Example
		note='Copies a value to the clipboard; its name and icon change with the outcome, which is also announced. It reads “Copy” again after 2 s.'
		title='CopyButton'
	>
		<span className={styles.inline}>
			ORD-2026-004512
			<CopyButton
				labels={{ copy: 'Copy order id' }}
				value='ORD-2026-004512'
			/>
		</span>
		<CopyButton
			iconOnly={false}
			value='EP-2026-004512'
			variant='outlined'
		/>
	</Example>
);

export const ButtonStatesExample = () => {
	const [isSaving, setIsSaving] = useState(false);

	return (
		<Example
			note='loading keeps the width, says it is busy and ignores clicks. With href it is a link that navigates through the router of the app.'
			title='Button: states and links'
		>
			<Button
				loading={isSaving}
				onClick={() => {
					setIsSaving(true);
					setTimeout(() => setIsSaving(false), 1500);
				}}
			>
				Record attempt
			</Button>
			<Button loading variant='outlined'>
				Sending
			</Button>
			<Button disabled>Disabled</Button>
			<Button href='/ui/foundations' icon='arrow-left' variant='outlined'>
				Go to Foundations
			</Button>
			<Button disabled href='/ui/foundations' variant='outlined'>
				Disabled link
			</Button>
			<div className={styles.brandSurface}>
				<Button variant='inverse'>On the primary color</Button>
			</div>
		</Example>
	);
};

export const ButtonGroupExample = () => (
	<Example
		layout='stack'
		note='Options of one decision, joined. block takes the width of its container.'
		title='ButtonGroup and block'
	>
		<ButtonGroup label='View'>
			<Button icon='list' variant='outlined'>
				List
			</Button>
			<Button icon='calendar' variant='outlined'>
				Calendar
			</Button>
			<Button icon='activity' variant='outlined'>
				Activity
			</Button>
		</ButtonGroup>
		<Button block>Submit report</Button>
	</Example>
);

export const PermissionGateExample = () => {
	const [role, setRole] = useState<Role>('reader');

	return (
		<Example
			layout='stack'
			note='Shows a part of the screen only to who has the permission. It hides, it does not protect: the API must check every call.'
			title='PermissionGate'
		>
			<SegmentedControl<Role>
				legend='Role'
				onValueChange={setRole}
				options={[
					{ label: 'Reader', value: 'reader' },
					{ label: 'Supervisor', value: 'supervisor' },
				]}
				value={role}
			/>
			<PermissionProvider
				can={(permission) => GRANTS[role].includes(permission)}
			>
				<PermissionGate
					fallback={
						<InfoNote>
							Only a supervisor can approve reports.
						</InfoNote>
					}
					permission='reports.approve'
				>
					<Button icon='check'>Approve report</Button>
				</PermissionGate>
			</PermissionProvider>
		</Example>
	);
};
