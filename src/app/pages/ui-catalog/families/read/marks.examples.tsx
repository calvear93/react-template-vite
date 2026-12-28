import {
	Avatar,
	Badge,
	BadgeList,
	Button,
	Chip,
	Indicator,
	Separator,
	StatusDot,
} from '#libs/ui-core';
import { useState } from 'react';
import { DEMO_WORKERS } from '../../catalog.fixture.ts';
import { Example } from '../../components/example/Example.tsx';
import styles from './marks.examples.module.css';

const PEOPLE = DEMO_WORKERS.slice(0, 3);

export const BadgeExample = () => (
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
);

export const BadgeListExample = () => (
	<Example
		layout='stack'
		note='The tags of a cell. Past max the rest is one «+N», which names them in its tooltip.'
		title='BadgeList'
	>
		<BadgeList items={['Urgent', 'Follow-up']} />
		<BadgeList
			items={[
				'Room 1',
				'Room 2',
				'Room 3',
				'Room 4',
				'Room 5',
				'Room 6',
				'Room 7',
			]}
			max={4}
		/>
		<BadgeList items={[]} />
	</Example>
);

export const ChipExample = () => {
	const [team, setTeam] = useState(PEOPLE);

	return (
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
	);
};

export const AvatarExample = () => (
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
);

export const IndicatorExample = () => (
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
		<Indicator label='Something new' position='bottom-end' tone='success'>
			<Avatar name='Ana Pérez Soto' />
		</Indicator>
	</Example>
);
