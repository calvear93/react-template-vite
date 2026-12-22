import {
	Alert,
	Button,
	Card,
	EmptyState,
	ErrorAlert,
	InfoNote,
	LoadingOverlay,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

export const AlertExample = () => {
	const [isWarningOpen, setIsWarningOpen] = useState(true);

	return (
		<Example
			layout='stack'
			note='What must be read before going on, with its icon and its title: never by color alone. The danger one is announced at once.'
			title='Alert'
		>
			<Alert title='Your report is in review'>
				We will let you know by email when there is a decision.
			</Alert>
			<Alert title='Certificate issued' tone='success'>
				You can download it from your history now.
			</Alert>
			{isWarningOpen ? (
				<Alert
					actions={
						<Button size='sm' variant='outlined'>
							Upload documents
						</Button>
					}
					onClose={() => setIsWarningOpen(false)}
					title='2 documents are missing'
					tone='warning'
				>
					You can send them until November 30.
				</Alert>
			) : (
				<Button
					onClick={() => setIsWarningOpen(true)}
					size='sm'
					variant='ghost'
				>
					Show the warning again
				</Button>
			)}
			<Alert title='Scheduled maintenance' tone='neutral'>
				The site will not be available on Saturday from 22:00 to 23:00.
			</Alert>
			<ErrorAlert
				error={{
					correlationId: '7f3a-91c2-4e0b',
					title: 'The employee was not created',
					message:
						'That email is already registered in another company. Check it or contact support.',
				}}
			/>
		</Example>
	);
};

export const InfoNoteExample = () => (
	<Example
		layout='stack'
		note='A note goes with the content and asks for nothing. An empty state is an answer: why it is empty and what to do.'
		title='InfoNote and EmptyState'
	>
		<InfoNote title='Deadline'>
			A report must be submitted within 24 hours of the incident.
		</InfoNote>
		<InfoNote icon='clock' tone='info'>
			The figures are updated every hour.
		</InfoNote>
		<InfoNote tone='warning'>
			The changes of this form are not saved by themselves.
		</InfoNote>
		<EmptyState
			action={<Button icon='plus'>Submit a report</Button>}
			title='No reports yet'
		>
			Once you submit one, it will show here with its status.
		</EmptyState>
	</Example>
);

export const LoadingOverlayExample = () => {
	const [isRefreshing, setIsRefreshing] = useState(false);

	return (
		<Example
			layout='stack'
			note='An area that refreshes keeps what it shows under a veil with its spinner, out of reach meanwhile. For a first load with nothing to show yet, Spinner or Skeleton.'
			title='LoadingOverlay'
		>
			<Button
				onClick={() => setIsRefreshing((value) => !value)}
				variant='outlined'
			>
				{isRefreshing ? 'Finish refreshing' : 'Refresh'}
			</Button>
			<LoadingOverlay label='Refreshing reports' visible={isRefreshing}>
				<Card title='Open reports'>
					12 open reports; 3 are due this week.{' '}
					<Button size='sm' variant='link'>
						See the reports
					</Button>
				</Card>
			</LoadingOverlay>
		</Example>
	);
};
