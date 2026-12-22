import {
	Avatar,
	Badge,
	Button,
	ButtonGroup,
	Chip,
	CopyButton,
	Indicator,
	InfoNote,
	Loading,
	LOADING_WAITS,
	PermissionGate,
	PermissionProvider,
	Progress,
	RingProgress,
	SegmentedControl,
	Separator,
	Skeleton,
	Spinner,
	SPINNER_VARIANTS,
	StatusDot,
	useTexts,
} from '#libs/ui-core';
import { useState } from 'react';
import { DEMO_WORKERS } from '../catalog.fixture.ts';
import { Example } from '../components/example/Example.tsx';
import styles from './actions.section.module.css';

const PEOPLE = DEMO_WORKERS.slice(0, 3);

type Role = 'reader' | 'supervisor';

/** What each role of the example may do. */
const GRANTS: Record<Role, readonly string[]> = {
	reader: ['reports.read'],
	supervisor: ['reports.read', 'reports.approve'],
};

const LongWaitExample = () => {
	const [run, setRun] = useState(0);
	const { messages } = useTexts().loading;
	// the messages of a long wait, four times sooner: nobody waits 20 s for an example
	const quick = LOADING_WAITS.map((after, index) => ({
		after: after / 4,
		text: messages[index] ?? '',
	}));

	return (
		<>
			<Loading
				key={run}
				label='Loading orders'
				messages={quick}
				size='lg'
			/>
			<div className={styles.inline}>
				<Button
					icon='refresh'
					onClick={() => setRun((count) => count + 1)}
					variant='outlined'
				>
					Repeat the wait
				</Button>
			</div>
		</>
	);
};

const ViewExample = () => {
	const [view, setView] = useState<'cards' | 'table'>('table');

	return (
		<Example
			note='Two to four options as joined buttons, one always chosen: the view of a list, a period. They are native radios: the arrows move and choose.'
			title='SegmentedControl'
		>
			<SegmentedControl
				legend='View of the list'
				onValueChange={setView}
				options={[
					{ icon: 'list', label: 'Table', value: 'table' },
					{ icon: 'document', label: 'Cards', value: 'cards' },
				]}
				value={view}
			/>
			<SegmentedControl
				defaultValue='quarter'
				legend='Period'
				options={[
					{ label: 'Month', value: 'month' },
					{ label: 'Quarter', value: 'quarter' },
					{ label: 'Year', value: 'year' },
				]}
				size='sm'
			/>
			<span role='status'>
				{view === 'table' ? 'Shown as a table' : 'Shown as cards'}
			</span>
		</Example>
	);
};

/**
 * Actions and status atoms of the kit: buttons, badges, chips, avatars and what
 * says that something is loading.
 *
 * @returns section
 */
export const ActionsSection = () => {
	const [role, setRole] = useState<Role>('reader');
	const [isSaving, setIsSaving] = useState(false);
	const [team, setTeam] = useState(PEOPLE);

	return (
		<>
			<Example
				note='A single main action (solid) per area. outlined or filled for the secondary ones, ghost for the way out, destructive for what removes.'
				title='Button: variants'
			>
				<Button>Save changes</Button>
				<Button variant='filled'>Add person</Button>
				<Button variant='outlined'>Export</Button>
				<Button variant='ghost'>Cancel</Button>
				<Button variant='destructive'>Remove access</Button>
				<Button variant='link'>View details</Button>
			</Example>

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
				<Button
					href='/ui/foundations'
					icon='arrow-left'
					variant='outlined'
				>
					Go to Foundations
				</Button>
				<Button disabled href='/ui/foundations' variant='outlined'>
					Disabled link
				</Button>
				<div className={styles.brandSurface}>
					<Button variant='inverse'>On the primary color</Button>
				</div>
			</Example>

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

			<Example
				note='A short state or category, always with its word. neutral is for what is not a state; primary, for a count.'
				title='Badge'
			>
				<Badge>Administrator</Badge>
				<Badge tone='brand'>Premium plan</Badge>
				<Badge dot tone='success'>
					Active
				</Badge>
				<Badge dot tone='warning'>
					Expiring soon
				</Badge>
				<Badge dot tone='danger'>
					Expired
				</Badge>
				<Badge dot tone='info'>
					In review
				</Badge>
				<Badge tone='primary'>12</Badge>
				<Badge size='sm' tone='success'>
					Small
				</Badge>
				<Badge size='lg' tone='info'>
					Large
				</Badge>
			</Example>

			<Example
				note='A choice already made. With onRemove it has a button that says what it removes.'
				title='Chip'
			>
				<Chip count={12}>Pending</Chip>
				<Chip>Read only</Chip>
				{team.map((person) => (
					<Chip
						key={person}
						onRemove={() =>
							setTeam(team.filter((name) => name !== person))
						}
					>
						{person}
					</Chip>
				))}
				<Chip size='sm'>Label</Chip>
				<Chip onRemove={() => setTeam(PEOPLE)} size='sm'>
					Reset
				</Chip>
			</Example>

			<Example
				note='The initials are always underneath; the photo goes over them when there is one. The status dot goes next to its text, or alone with a label.'
				title='Avatar and StatusDot'
			>
				<Avatar name='Anna Schmidt' size='sm' />
				<Avatar name='John Carter' />
				<Avatar name='Mary Jane Wilson' size='lg' />
				<Separator orientation='vertical' />
				<span className={styles.inline}>
					<StatusDot tone='success' /> Online
				</span>
				<span className={styles.inline}>
					<StatusDot pulse tone='warning' /> Syncing
				</span>
				<span className={styles.inline}>
					<StatusDot tone='danger' /> Offline
				</span>
				<span className={styles.inline}>
					<StatusDot tone='neutral' /> Inactive
				</span>
			</Example>

			<Example
				note='A dot or a count over the corner of an icon or an avatar. Over max it shows “99+”; at zero it draws nothing. label says what it means: the figure alone is not read.'
				title='Indicator'
			>
				<Indicator count={3} label='3 pending'>
					<Button icon='inbox' iconOnly variant='ghost'>
						Inbox, 3 pending
					</Button>
				</Indicator>
				<Indicator count={120} label='Over 99 notices' tone='danger'>
					<Button icon='mail' iconOnly variant='ghost'>
						Notices, over 99
					</Button>
				</Indicator>
				<Indicator
					label='Something new'
					position='bottom-end'
					tone='success'
				>
					<Avatar name='Ana Pérez Soto' />
				</Indicator>
			</Example>

			<ViewExample />

			<Example
				layout='stack'
				note='Spinner for a short wait, Skeleton for content of a known shape, Progress when it is known how much is left.'
				title='Waiting: Spinner, Skeleton and Progress'
			>
				<div className={styles.inline}>
					<Spinner />
					<Spinner label='Loading orders' showLabel />
				</div>
				<Separator />
				<div className={styles.skeleton}>
					<Skeleton height='48px' width='48px' />
					<div className={styles.lines}>
						<Skeleton width='40%' />
						<Skeleton width='75%' />
					</div>
				</div>
				<Separator />
				<Progress label='Documents uploaded' max={5} value={3} />
				<Progress label='Upload failed' tone='danger' value={40} />
				<Progress label='Sending' />
			</Example>

			<Example
				layout='stack'
				note='The drawing of a loader is one of seven, in two tones: the one that keeps contrast and the signature. core is the one of a control, drops the one of an area, and any of them does for both. Inside a button both tones are the color of its text.'
				title='Spinner: variants'
			>
				<div className={styles.variants}>
					{SPINNER_VARIANTS.map((variant) => (
						<div className={styles.variant} key={variant}>
							{/* a catalog of drawings: one voice saying «Loading» twenty-one times is none */}
							<div aria-hidden className={styles.sizes}>
								<Spinner role={undefined} variant={variant} />
								<Spinner
									role={undefined}
									size='md'
									variant={variant}
								/>
								<Spinner
									role={undefined}
									size='lg'
									variant={variant}
								/>
							</div>
							<code>{variant}</code>
						</div>
					))}
				</div>
				<Separator />
				<div className={styles.inline}>
					<Button loading>Save changes</Button>
					<Button loading variant='outlined'>
						Export to Excel
					</Button>
					<Spinner label='Searching the catalog' showLabel />
				</div>
			</Example>

			<Example
				layout='stack'
				note='Loading for an area or a page that loads: the drops of the kit, or any other variant. When the wait grows long the text changes to say it is still loading; here the changes come at 1, 2.5 and 5 s instead of 4, 10 and 20.'
				title='Loading'
			>
				<div className={styles.variants}>
					{SPINNER_VARIANTS.map((variant) => (
						<Loading
							key={variant}
							label={variant}
							messages={false}
							role={undefined}
							variant={variant}
						/>
					))}
				</div>
				<Separator />
				<LongWaitExample />
			</Example>

			<Example
				note='A share as a ring, its figure in the center: the one of a KPI. It is said as a percentage even when the center shows something else.'
				title='RingProgress'
			>
				<RingProgress label='Closed cases' value={72} />
				<RingProgress
					label='Documents received'
					max={8}
					tone='warning'
					value={6}
				>
					6 of 8
				</RingProgress>
				<RingProgress
					label='Deadline used'
					size='sm'
					tone='danger'
					value={95}
				/>
				<RingProgress
					label='Trainings'
					size='lg'
					tone='success'
					value={100}
				/>
			</Example>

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
		</>
	);
};
