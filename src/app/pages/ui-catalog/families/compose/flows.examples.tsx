import {
	Button,
	Card,
	DataGrid,
	DatePicker,
	Field,
	formatAmount,
	FormDialog,
	FormSection,
	FormSections,
	Input,
	InputAmount,
	InputPhone,
	InputRut,
	Repeater,
	SegmentedControl,
	Select,
	Switch,
	Textarea,
	toast,
	useLocale,
	Wizard,
} from '#libs/ui-core';
import { useState } from 'react';
import { wait } from '../../catalog.fixture.ts';
import { Example } from '../../components/example/Example.tsx';
import styles from './flows.examples.module.css';

const EXPENSES = [
	{ label: 'Medical visit', value: 'visit' },
	{ label: 'Medicines', value: 'medicines' },
	{ label: 'Transport', value: 'transport' },
];

interface Contact {
	id: string;
	name: string;
	phone: string;
}

let contactCount = 0;

const newContact = (): Contact => ({
	id: `contact-${++contactCount}`,
	name: '',
	phone: '',
});

const NAV_PLACEMENTS = [
	{ label: 'At the left', value: 'side' },
	{ label: 'On top', value: 'top' },
] as const;

const SECTION_VARIANTS = [
	{ label: 'A card per section', value: 'card' },
	{ label: 'Boxes in one card', value: 'box' },
] as const;

/**
 * A long form in sections, with its index and what is missing in each one.
 *
 * @returns example
 */
export const FormSectionsExample = () => {
	const [placement, setPlacement] = useState<'side' | 'top'>('side');
	const [variant, setVariant] = useState<'box' | 'card'>('card');
	const [hasNav, setHasNav] = useState(true);
	const [hasStatus, setHasStatus] = useState(true);

	const form = (
		<form
			aria-label='Report by sections'
			noValidate
			onSubmit={(event) => event.preventDefault()}
		>
			<FormSections
				navLabel='Parts of the report'
				navPlacement={placement}
				showNav={hasNav}
				showStatus={hasStatus}
				variant={variant}
			>
				<FormSection id='report-worker' title='Worker'>
					<div className={styles.fields}>
						<Field label='RUT' required>
							<InputRut defaultValue='12345678-5' />
						</Field>
						<Field label='Name' required>
							<Input defaultValue='Ana Rojas Pérez' />
						</Field>
					</div>
				</FormSection>
				<FormSection id='report-accident' title='Accident'>
					<div className={styles.fields}>
						<Field label='Date' required>
							<DatePicker defaultValue='2026-12-18' />
						</Field>
						<Field label='Place' required>
							<Input />
						</Field>
						<Field label='Description' required>
							<Textarea rows={5} />
						</Field>
					</div>
				</FormSection>
				<FormSection id='report-injury' title='Injury'>
					<div className={styles.fields}>
						<Field label='Part of the body' required>
							<Input defaultValue='Right hand' />
						</Field>
						<Field label='Diagnosis' required>
							<Input />
						</Field>
						<Field label='Remarks'>
							<Textarea rows={5} />
						</Field>
					</div>
				</FormSection>
				<FormSection id='report-notes' title='Notes'>
					<Field label='Comment'>
						<Input />
					</Field>
				</FormSection>
				<FormSection id='report-company' title='Company'>
					<Field label='Company name' required>
						<Input />
					</Field>
				</FormSection>
				<div>
					<Button type='submit'>Send report</Button>
				</div>
			</FormSections>
		</form>
	);

	return (
		<Example
			layout='stack'
			note='A long form in sections: a card each, or boxes inside one card with the whole form. The index and its indicators are optional: at the left it says how many fields are missing and sums up the progress; on top it is a row with a count. What is missing is an error once the form is sent. A section that asks for nothing is optional and does not count.'
			title='FormSections'
		>
			<div className={styles.options}>
				<SegmentedControl
					legend='Index'
					onValueChange={setPlacement}
					options={NAV_PLACEMENTS}
					value={placement}
				/>
				<SegmentedControl
					legend='Sections'
					onValueChange={setVariant}
					options={SECTION_VARIANTS}
					value={variant}
				/>
				<Switch
					checked={hasNav}
					onChange={(event) => setHasNav(event.target.checked)}
				>
					With index
				</Switch>
				<Switch
					checked={hasStatus}
					onChange={(event) => setHasStatus(event.target.checked)}
				>
					With indicators
				</Switch>
			</div>
			<div className={styles.scroller}>
				{variant === 'box' ? (
					<Card title='Accident report'>{form}</Card>
				) : (
					form
				)}
			</div>
		</Example>
	);
};

/**
 * A list of contacts, as many as the person needs.
 *
 * @returns example
 */
export const RepeaterExample = () => {
	const [contacts, setContacts] = useState<Contact[]>([
		{ id: 'contact-emma', name: 'Emma Johnson', phone: '5551234567' },
	]);

	return (
		<Example
			layout='stack'
			note='A list of items of one shape: each row with its name («Contact 2»), its buttons to move it up or down and the one to remove it. Adding one moves the focus to the first field of the new row; removing one, to the row that took its place; moving one keeps it on the button and says the new place. It asks before removing a row with data.'
			title='Repeater'
		>
			<Repeater
				confirmRemove={(contact) =>
					contact.name !== '' || contact.phone !== ''
				}
				createItem={newContact}
				empty={<p className={styles.muted}>No emergency contacts.</p>}
				getKey={(contact) => contact.id}
				items={contacts}
				label='Emergency contacts'
				labels={{
					add: 'Add contact',
					item: (position) => `Contact ${position}`,
					max: (max) => `Up to ${max} contacts`,
				}}
				max={3}
				onValueChange={setContacts}
				renderItem={(contact, { label, update }) => (
					<>
						<Field label={`Name of ${label}`}>
							<Input
								onChange={(event) =>
									update({
										...contact,
										name: event.target.value,
									})
								}
								value={contact.name}
							/>
						</Field>
						<Field label={`Phone of ${label}`}>
							<InputPhone
								maxLength={10}
								onChange={(event) =>
									update({
										...contact,
										phone: event.target.value,
									})
								}
								prefix='+1'
								value={contact.phone}
							/>
						</Field>
					</>
				)}
				reorderable
			/>
		</Example>
	);
};

/**
 * A form in a dialog that waits for its data and asks before dropping changes.
 *
 * @returns example
 */
export const LoadedDialogExample = () => {
	const [isOpen, setIsOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [isDirty, setIsDirty] = useState(false);

	const open = async () => {
		setIsDirty(false);
		setIsLoading(true);
		setIsOpen(true);
		await wait(900);
		setIsLoading(false);
	};

	return (
		<Example
			note='A form that saves, in a dialog: it waits for the data it needs, it cannot be closed while it saves and, with unsaved changes, it asks before dropping them.'
			title='FormDialog with changes and data to load'
		>
			<Button icon='edit' onClick={() => void open()} variant='outlined'>
				Edit address
			</Button>
			<FormDialog
				formProps={{ onChange: () => setIsDirty(true) }}
				isDirty={isDirty}
				load={{ isLoading }}
				onOpenChange={setIsOpen}
				onSubmit={async () => {
					await wait(900);
					toast('Address updated', { tone: 'success' });
				}}
				open={isOpen}
				submitLabel='Save address'
				title='Edit address'
			>
				<Field label='Street and number' required>
					<Input defaultValue='1600 Pennsylvania Avenue' />
				</Field>
				<Field label='City'>
					<Input defaultValue='Springfield' />
				</Field>
			</FormDialog>
		</Example>
	);
};

/**
 * A process in steps: a refund request.
 *
 * @returns example
 */
export const WizardExample = () => {
	const { currency, locale } = useLocale();
	const [emailError, setEmailError] = useState<string>();
	const [summary, setSummary] = useState({ amount: 0, email: '', kind: '' });
	const kind = EXPENSES.find((item) => item.value === summary.kind);

	return (
		<Example
			layout='stack'
			note='A process in steps: the Stepper on top, the step in progress and the bar of actions. «Next» checks the step before going on; what was typed stays when going back, and the last step sends the whole form. The steps already gone through in the Stepper are buttons: back to any of them, and forward up to the furthest reached, checking the steps on the way. The focus goes to the title of each step.'
			title='Wizard'
		>
			<Wizard
				allowStepJump
				aria-label='Refund request'
				headingLevel={3}
				labels={{ submit: 'Send the request' }}
				onSubmit={async () => {
					await wait(900);
					toast('Refund request sent', {
						tone: 'success',
					});
				}}
				steps={[
					{
						description: 'Who asks for the refund.',
						title: 'Worker',
						content: (
							<div className={styles.fields}>
								<Field
									error={emailError}
									label='Email of the worker'
									required
								>
									<Input name='email' type='email' />
								</Field>
								<Field label='Name'>
									<Input
										defaultValue='Emma Johnson'
										name='name'
									/>
								</Field>
							</div>
						),
						onNext: (data) => {
							const hasEmail = Boolean(data.get('email'));

							setEmailError(
								hasEmail ? undefined : 'Type the email',
							);

							return hasEmail;
						},
					},
					{
						description: 'What was paid, and why.',
						title: 'Expenses',
						content: (
							<div className={styles.fields}>
								<Field label='Kind of expense'>
									<Select name='kind' options={EXPENSES} />
								</Field>
								<Field label='Amount'>
									<InputAmount
										defaultValue={450}
										name='amount'
									/>
								</Field>
							</div>
						),
						onNext: (data) =>
							setSummary({
								amount: Number(data.get('amount')),
								email: String(data.get('email')),
								kind: String(data.get('kind')),
							}),
					},
					{
						description: 'Check the data before sending it.',
						title: 'Review',
						content: (
							<DataGrid
								entries={[
									{ label: 'Email', value: summary.email },
									{
										label: 'Kind of expense',
										value: kind?.label ?? '—',
									},
									{
										label: 'Amount',
										value: formatAmount(
											summary.amount,
											currency,
											locale,
										),
									},
								]}
							/>
						),
					},
				]}
				stickyActions={false}
			/>
		</Example>
	);
};
