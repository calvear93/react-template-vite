import {
	AlertDialog,
	Avatar,
	Badge,
	Button,
	Checkbox,
	Dialog,
	Drawer,
	Field,
	formatDate,
	HoverCard,
	Input,
	MultiSelect,
	toast,
	useConfirm,
	useDialogs,
	useLocale,
	useUnsavedChanges,
} from '#libs/ui-core';
import { useState } from 'react';
import { DEMO_STATES, REPORT_STATES } from '../../catalog.fixture.ts';
import { Example } from '../../components/example/Example.tsx';
import styles from './dialogs.examples.module.css';

const STATES = DEMO_STATES.map((value) => ({
	label: REPORT_STATES[value].label,
	value,
}));

const NOT_ASKED = 'Not asked yet';

/**
 * The questions an app asks with one call each: a notice, a choice, a text, and a
 * confirmation that asks for a text to be typed.
 *
 * @returns example of the generic dialogs
 */
export const DialogsExample = () => {
	const { alert, choose, confirm, prompt } = useDialogs();
	const [answer, setAnswer] = useState(NOT_ASKED);

	return (
		<Example
			note='One call per question, from a handler: alert (something to read), choose (one of several answers), prompt (a text) and confirm with requireText (something must be typed before what cannot be undone). Each one returns a promise with the answer.'
			title='useDialogs: notice, choices and text'
		>
			<Button
				onClick={async () => {
					await alert({
						title: 'Your session is about to expire',
						tone: 'warning',
						message:
							'Save your work: in five minutes you will have to sign in again.',
					});
					setAnswer('Notice read');
				}}
				variant='outlined'
			>
				Show a notice
			</Button>
			<Button
				onClick={async () => {
					const chosen = await choose({
						message: 'If you leave now, they are lost.',
						title: 'There are unsaved changes',
						options: [
							{
								label: 'Discard',
								tone: 'danger',
								value: 'Discarded the changes',
							},
							{
								label: 'Save and leave',
								value: 'Saved and left',
							},
						],
					});

					setAnswer(chosen ?? 'Kept editing');
				}}
				variant='outlined'
			>
				Choose an option
			</Button>
			<Button
				onClick={async () => {
					const format = await choose({
						title: 'Export the reports',
						tone: 'info',
						options: [
							{
								description: 'One sheet per month',
								icon: 'document',
								label: 'Excel',
								value: 'Exported to Excel',
							},
							{
								description: 'Ready to print',
								icon: 'printer',
								label: 'PDF',
								value: 'Exported to PDF',
							},
						],
					});

					setAnswer(format ?? 'Did not export');
				}}
				variant='outlined'
			>
				Choose from a list
			</Button>
			<Button
				onClick={async () => {
					const reason = await prompt({
						confirmLabel: 'Reject',
						label: 'Reason',
						message: 'The employee will see this reason.',
						multiline: true,
						required: true,
						title: 'Reject the report',
					});

					setAnswer(reason ? `Reason: ${reason}` : 'Did not reject');
				}}
				variant='outlined'
			>
				Ask for a text
			</Button>
			<Button
				onClick={async () => {
					const isSure = await confirm({
						confirmLabel: 'Delete',
						requireText: 'ACME-0042',
						title: 'Delete the company',
						tone: 'danger',
						message:
							'Its branches and its reports are deleted. This cannot be undone.',
					});

					setAnswer(isSure ? 'Company deleted' : 'Did not delete');
				}}
				variant='destructive'
			>
				Delete the company
			</Button>
			<output>{answer}</output>
		</Example>
	);
};

/**
 * Modals and toasts of the kit: Dialog, FormDialog, AlertDialog (and
 * `useConfirm`), Drawer and `toast`.
 *
 * @returns section
 */
/** The palette of the catalog: its pages, and an action that only says it ran. */
export const UnsavedExample = () => {
	const [note, setNote] = useState('');
	const [answer, setAnswer] = useState('Not asked yet');
	const { confirmLeave } = useUnsavedChanges(note !== '');

	return (
		<Example
			layout='stack'
			note='Before leaving a form with changes it asks what FormDialog asks; on closing or reloading the tab the browser asks. In a page: useUnsavedChangesGuard(isDirty).'
			title='useUnsavedChanges'
		>
			<Field label='Notes on the accident'>
				<Input
					onChange={(event) => setNote(event.target.value)}
					value={note}
				/>
			</Field>
			<Button
				onClick={async () =>
					setAnswer(
						(await confirmLeave())
							? 'Left without saving'
							: 'Kept editing',
					)
				}
				variant='outlined'
			>
				Back to the list
			</Button>
			<p role='status'>{answer}</p>
		</Example>
	);
};

export const DialogExample = () => {
	const { locale } = useLocale();
	const [isOpen, setIsOpen] = useState(false);
	const close = () => setIsOpen(false);

	return (
		<Example
			note='A short task or a decision over the page. The focus stays inside and goes back to what opened it; Escape, the veil and its button ask to close.'
			title='Dialog'
		>
			<Button onClick={() => setIsOpen(true)} variant='outlined'>
				View the details of the report
			</Button>
			<Dialog
				description={`Issued on ${formatDate('2026-11-02', locale)} at 09:14`}
				footer={<Button onClick={close}>Got it</Button>}
				onOpenChange={close}
				open={isOpen}
				title='Report INC-2026-001482'
			>
				<p>
					The report was received and is under medical evaluation. We
					will let you know by email when there is a decision.
				</p>
			</Dialog>
		</Example>
	);
};

export const AlertDialogExample = () => {
	const confirm = useConfirm();
	const [isOpen, setIsOpen] = useState(false);
	const [answer, setAnswer] = useState(NOT_ASKED);

	return (
		<Example
			note='Only for what cannot be undone. The focus starts on Cancel, the veil does not close it and the buttons say the effect. From a handler: useConfirm().'
			title='AlertDialog and useConfirm'
		>
			<Button onClick={() => setIsOpen(true)} variant='destructive'>
				Remove access
			</Button>
			<AlertDialog
				confirmLabel='Remove access'
				onConfirm={() => toast('Access removed', { tone: 'success' })}
				onOpenChange={setIsOpen}
				open={isOpen}
				title='Remove the access of Anna Schmidt?'
				tone='danger'
			>
				She will no longer see the records of the company. You can give
				her access again later.
			</AlertDialog>

			<Button
				onClick={async () => {
					const isSure = await confirm({
						confirmLabel: 'Leave without saving',
						labels: { cancel: 'Keep editing' },
						message: 'The changes of this form will be lost.',
						title: 'Leave without saving?',
					});

					setAnswer(isSure ? 'Left without saving' : 'Kept editing');
				}}
				variant='outlined'
			>
				Ask with useConfirm
			</Button>
			<output>{answer}</output>
		</Example>
	);
};

export const DrawerExample = () => {
	const [open, setOpen] = useState<'drawer' | 'left'>();
	const close = () => setOpen(undefined);

	return (
		<Example
			note='A secondary task that leaves the page in sight: a fixed header and footer, a body that scrolls.'
			title='Drawer'
		>
			<Button
				icon='filter'
				onClick={() => setOpen('drawer')}
				variant='outlined'
			>
				Filters
			</Button>
			<Button onClick={() => setOpen('left')} variant='ghost'>
				Panel on the left
			</Button>
			<Drawer
				footer={
					<>
						<Button onClick={close} variant='ghost'>
							Clear
						</Button>
						<Button onClick={close}>Apply filters</Button>
					</>
				}
				onOpenChange={close}
				open={open === 'drawer'}
				title='Filters'
			>
				<div className={styles.stack}>
					<Field label='Search'>
						<Input placeholder='Reference or employee' />
					</Field>
					<Field label='Statuses'>
						<MultiSelect
							options={STATES}
							placeholder='All the statuses'
						/>
					</Field>
					<Checkbox>Only open reports</Checkbox>
					<Checkbox>With pending documents</Checkbox>
				</div>
			</Drawer>
			<Drawer
				onOpenChange={close}
				open={open === 'left'}
				side='left'
				size='sm'
				title='Menu'
			>
				<p>A narrow panel from the left edge.</p>
			</Drawer>
		</Example>
	);
};

export const HoverCardExample = () => (
	<Example
		note='A preview of what a link names: it opens when the pointer rests on it a moment or the keyboard reaches it, and stays while the pointer or the focus is on the link or the card. A touch screen has no hover: what it shows is also on the page of the link.'
		title='HoverCard'
	>
		<HoverCard
			content={
				<>
					<Avatar name='Anna Schmidt' />
					<strong>Anna Schmidt</strong>
					<span>Warehouse operator · ID 1042</span>
					<Badge tone='warning'>On leave</Badge>
				</>
			}
		>
			<a href='/detail'>Anna Schmidt</a>
		</HoverCard>
	</Example>
);
