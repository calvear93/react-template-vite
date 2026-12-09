import {
	Button,
	Checkbox,
	Field,
	formatAmount,
	formatRut,
	Input,
	InputAmount,
	InputPhone,
	InputRut,
	Label,
	NumberInput,
	PasswordInput,
	PinInput,
	RadioGroup,
	Rating,
	type RutStatus,
	Select,
	Slider,
	Switch,
	TagsInput,
	Textarea,
	useLocale,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../components/example/Example.tsx';
import styles from './fields.section.module.css';

const SELECT_PLACEHOLDER = 'Select…';

const CITIES = [
	{
		label: 'Europe',
		options: [
			{ label: 'London', value: 'EU-LON' },
			{ label: 'Paris', value: 'EU-PAR' },
			{ label: 'Zürich', value: 'EU-ZRH' },
		],
	},
	{
		label: 'Americas',
		options: [
			{ label: 'New York', value: 'AM-NYC' },
			{ label: 'Toronto', value: 'AM-YTO' },
		],
	},
];

const PRIORITIES = [
	{
		label: 'Standard · delivered and installed with every item of the order',
		value: 'NORM',
	},
	{ label: 'Express', value: 'EXP' },
	{ label: 'Pickup', value: 'PICK' },
];

const REGIONS = [
	{ label: 'North America', value: 'NA' },
	{ label: 'Latin America', value: 'LA' },
	{ label: 'Europe', value: 'EU' },
	{ label: 'Asia-Pacific', value: 'AP' },
	{ disabled: true, label: 'Antarctica (no coverage)', value: 'AQ' },
];

const ROLES = [
	{
		description: 'Sees the records of their company',
		label: 'Viewer',
		value: 'reader',
	},
	{
		description: 'Creates and corrects records',
		label: 'Editor',
		value: 'editor',
	},
	{
		description: 'Also manages the users',
		label: 'Administrator',
		value: 'admin',
	},
] as const;

const RUT_STATUS = {
	invalid: 'not valid',
	valid: 'valid',
	empty: 'empty',
	incomplete: 'incomplete',
	text: 'not a RUT',
} as const satisfies Record<RutStatus, string>;

/** The limits of the amount of the demo, in the currency of the app. */
const INCOME = { max: 5_000_000, min: 1000 } as const;

const DemoForm = () => {
	const [sent, setSent] = useState<string>();

	return (
		<form
			className={styles.form}
			onSubmit={(event) => {
				event.preventDefault();

				const data = new FormData(event.currentTarget);

				setSent(
					[...data.entries()]
						.map(([key, value]) => `${key}=${String(value)}`)
						.join(' · '),
				);
			}}
		>
			<Field label='Name' required>
				<Input name='name' />
			</Field>
			<Field label='Budget'>
				<InputAmount name='budget' />
			</Field>
			<Checkbox name='accept' value='yes'>
				I accept the terms
			</Checkbox>
			<Button type='submit'>Send data</Button>
			<p className={styles.status} role='status'>
				{sent ? `Sent: ${sent}` : 'Not sent yet'}
			</p>
		</form>
	);
};

/**
 * Form controls of the kit: the labelled field and every control that goes
 * inside it, with their sizes, hints, errors and domain inputs (amount, phone,
 * Chilean RUT).
 *
 * @returns section
 */
const KINDS = [
	{ label: 'Scheduled', value: 'scheduled' },
	{ label: 'Walk-in', value: 'walk-in' },
	{ label: 'Emergency', value: 'emergency' },
];

export const FieldsSection = () => {
	const { currency, locale } = useLocale();
	const [email, setEmail] = useState('anna@');
	const [query, setQuery] = useState('');
	const [kind, setKind] = useState<string>();
	const [score, setScore] = useState<number | null>(null);
	const [rut, setRut] = useState<{ status: RutStatus; value: string }>({
		status: 'empty',
		value: '',
	});
	const [role, setRole] = useState<(typeof ROLES)[number]['value']>('editor');

	return (
		<>
			<Example
				layout='columns'
				note='Every control has its label. The requirement goes in the hint, before the attempt; the error says what happened and the way out, and stays tied to the field.'
				title='Field and Input'
			>
				<Field label='Name' required>
					<Input autoComplete='given-name' name='name' />
				</Field>
				<Field
					hint='We will write to you only about this request'
					label='Email'
					optional
				>
					<Input name='email' placeholder='name@example.com' />
				</Field>
				<Field
					error={
						email.includes('@') && email.includes('.')
							? undefined
							: 'Type the whole email, like name@example.com'
					}
					label='Contact email'
				>
					<Input
						onChange={(event) => setEmail(event.target.value)}
						type='email'
						value={email}
					/>
				</Field>
				<Field label='Reference (read only)'>
					<Input defaultValue='INC-2026-001482' disabled />
				</Field>
				<Field hint='By number, ID or name' label='Search a report'>
					<Input
						clearable
						name='q'
						onChange={(event) => setQuery(event.target.value)}
						placeholder='Number, ID or name'
						type='search'
						value={query}
					/>
				</Field>
			</Example>

			<Example
				layout='columns'
				note='Field already draws the label. Label alone is for a control that is not inside a Field: it is tied with htmlFor, and the required mark goes with the required of the control.'
				title='Label'
			>
				<div>
					<Label htmlFor='catalog-label-folio' required>
						Number
					</Label>
					<Input id='catalog-label-folio' required />
				</div>
				<div>
					<Label htmlFor='catalog-label-note' optional>
						Note
					</Label>
					<Input id='catalog-label-note' />
				</div>
			</Example>

			<Example
				layout='columns'
				note='One height per size, the same for Input, Select and the domain fields.'
				title='Sizes'
			>
				<Field label='Small (36 px)'>
					<Input placeholder='sm' size='sm' />
				</Field>
				<Field label='Medium (42 px)'>
					<Input placeholder='md' />
				</Field>
				<Field label='Large (48 px)'>
					<Input placeholder='lg' size='lg' />
				</Field>
			</Example>

			<Example
				layout='columns'
				note='The native select: its keyboard and its mobile picker; where the browser allows it, the kit draws the open list.'
				title='Select and Textarea'
			>
				<Field label='Region' required>
					<Select
						name='region'
						options={REGIONS}
						placeholder={SELECT_PLACEHOLDER}
					/>
				</Field>
				<Field
					error='Choose the type of incident'
					label='Type of incident'
				>
					<Select defaultValue='' placeholder={SELECT_PLACEHOLDER}>
						<option value='work'>At work</option>
						<option value='commute'>On the way to work</option>
					</Select>
				</Field>
				<Field
					className={styles.wide}
					hint='What happened, where and when'
					label='Description of the incident'
				>
					<Textarea autoGrow name='description' />
				</Field>
			</Example>

			<Example
				layout='columns'
				note='The options of a select can go in groups: a group is only a heading, it cannot be chosen. The amount gets its thousands separators while it is typed, takes the decimals of its currency and sends the clean number.'
				title='Select with groups and InputAmount'
			>
				<Field label='City'>
					<Select
						name='city'
						options={CITIES}
						placeholder={SELECT_PLACEHOLDER}
					/>
				</Field>
				<Field
					hint={`Between ${formatAmount(INCOME.min, currency, locale)} and ${formatAmount(INCOME.max, currency, locale)}`}
					label='Annual income'
				>
					<InputAmount
						max={INCOME.max}
						min={INCOME.min}
						name='income'
					/>
				</Field>
			</Example>

			<Example
				layout='columns'
				note='A select that shares a row with other controls takes truncate: closed it stays on one line, cut with an ellipsis; the open list shows each option whole.'
				title='One-line Select'
			>
				<Field label='Order'>
					<Input name='order' placeholder='Order number' />
				</Field>
				<Field label='Priority'>
					<Select
						defaultValue='NORM'
						name='priority'
						options={PRIORITIES}
						truncate
					/>
				</Field>
				<Field label='Priority (without truncate)'>
					<Select
						defaultValue='NORM'
						name='priority-wrap'
						options={PRIORITIES}
					/>
				</Field>
			</Example>

			<Example
				layout='columns'
				note='A measure with decimals, a unit and limits: a comma or a dot is the decimal separator the language writes; ↑ ↓ add the step, PageUp and PageDown ten, Home and End go to the limits. Out of them it says so when the field is left and stops the form; it never changes the number by itself.'
				title='NumberInput'
			>
				<Field label='Temperature'>
					<NumberInput
						decimals={1}
						defaultValue={36.5}
						max={42}
						min={34}
						name='temperature'
						step={0.1}
						unit='°C'
						unitLabel='degrees'
					/>
				</Field>
				<Field hint='Between 1 and 300 kg' label='Weight'>
					<NumberInput
						decimals={1}
						max={300}
						min={1}
						name='weight'
						unit='kg'
					/>
				</Field>
				<Field label='Daily doses'>
					<NumberInput
						defaultValue={1}
						max={6}
						min={1}
						name='doses'
						stepper
					/>
				</Field>
			</Example>

			<Example
				note='A value on a scale, with the pointer or the arrows: the names of the marks go under the track and the value is said in words. Without a value it starts at the minimum, never at one nobody chose.'
				title='Slider'
			>
				<Field label='Pain (VAS)'>
					<Slider
						formatValue={(value) => `${value} of 10`}
						marks={[
							{ label: 'No pain', value: 0 },
							{ label: '5', value: 5 },
							{ label: 'Worst', value: 10 },
						]}
						max={10}
						name='pain'
						showValue
					/>
				</Field>
			</Example>

			<Example
				note='Free texts as tags: Enter or a comma adds one, a pasted list split by commas adds each; a repeated one, or one that validate refuses, stays in the box with why. Backspace on an empty box removes the last.'
				title='TagsInput'
			>
				<Field hint='Split with a comma or Enter' label='Keywords'>
					<TagsInput
						defaultValue={['backache', 'sprain']}
						maxTags={6}
						name='keywords'
						validate={(tag) =>
							tag.length < 3
								? 'Type at least 3 letters'
								: undefined
						}
					/>
				</Field>
			</Example>

			<Example
				layout='columns'
				note='A box per character: the focus moves on while it is typed, Backspace goes back, a paste or the code the browser reads fills them all. A half-typed code says so when it is left and stops the form.'
				title='PinInput'
			>
				<Field
					hint='We sent it to your email'
					label='Verification code'
				>
					<PinInput name='otp' required />
				</Field>
				<Field label='PIN (hidden)'>
					<PinInput length={4} mask name='pin' />
				</Field>
			</Example>

			<Example
				note='Stars that are native radios: a press or the arrows choose, and the name of the value is written beside them. readOnly shows a score, decimals included.'
				title='Rating'
			>
				<Rating
					legend='How was the service?'
					name='score'
					valueLabels={[
						'Very bad',
						'Bad',
						'Fair',
						'Good',
						'Very good',
					]}
				/>
				<Rating legend='Average satisfaction' readOnly value={4.3} />
			</Example>

			<Example
				layout='columns'
				note='The prefix of a phone is shown and never typed. InputRut is the field of a Chilean national ID (RUT), for the apps that need one: it is formatted while it is typed, without refusing keys, and checked when the field is left.'
				title='Domain fields: InputPhone and InputRut'
			>
				<Field hint='10 digits, without the +1' label='Mobile'>
					<InputPhone maxLength={10} name='mobile' prefix='+1' />
				</Field>
				<Field hint='With its country code' label='Phone'>
					<InputPhone name='phone' />
				</Field>
				<Field
					hint={`Value: ${formatRut(rut.value)}`}
					label='Chilean ID (RUT)'
					required
				>
					<InputRut
						name='rut'
						onValueChange={(value, status) =>
							setRut({ status, value })
						}
					/>
				</Field>
				<p className={styles.status} role='status'>
					Status of the RUT: <strong>{RUT_STATUS[rut.status]}</strong>
				</p>
			</Example>

			<Example
				layout='stack'
				note='The whole row toggles the box. The text is its name; the description describes it.'
				title='Checkbox'
			>
				<Checkbox
					defaultChecked
					description='You can withdraw it whenever you want'
					name='terms'
				>
					I allow the use of my data for this request
				</Checkbox>
				<Checkbox name='copy'>Send me a copy by email</Checkbox>
				<Checkbox disabled>Not available for your company</Checkbox>
				<Checkbox size='sm'>Small</Checkbox>
			</Example>

			<Example
				layout='stack'
				note='One of a few options, all in sight. As cards when each option needs its description.'
				title='RadioGroup'
			>
				<RadioGroup
					defaultValue='work'
					hint='You can correct it later'
					legend='Type of incident'
					name='kind'
					options={[
						{ label: 'At work', value: 'work' },
						{ label: 'On the way to work', value: 'commute' },
						{
							disabled: true,
							label: 'Occupational disease',
							value: 'ill',
						},
					]}
					orientation='horizontal'
				/>
				<RadioGroup
					legend='Role of the user'
					name='role'
					onValueChange={setRole}
					options={ROLES}
					required
					value={role}
					variant='cards'
				/>
				<RadioGroup
					error='Choose how you want to get the certificate'
					legend='Delivery of the certificate'
					options={[
						{ label: 'By email', value: 'mail' },
						{ label: 'Pick up at a branch', value: 'branch' },
					]}
				/>
			</Example>

			<Example
				layout='stack'
				note='An on/off with an immediate effect. In a form that is sent later, use a Checkbox.'
				title='Switch'
			>
				<Switch
					defaultChecked
					description='An email for every change of status'
					stateLabels={['On', 'Off']}
				>
					Email notifications
				</Switch>
				<Switch stateLabels={['Yes', 'No']}>Maintenance mode</Switch>
				<Switch disabled size='sm'>
					Automatic sync (not available)
				</Switch>
			</Example>

			<Example
				layout='columns'
				note='Two thumbs for a range of a scale: they never cross, and each end travels with its name in the form.'
				title='Slider with a range'
			>
				<Field hint='In completed years' label='Age range'>
					<Slider
						defaultValue={[18, 65]}
						endName='ageTo'
						formatValue={(value) => `${value} years`}
						max={90}
						minDistance={5}
						range
						showValue
						startName='ageFrom'
					/>
				</Field>
			</Example>

			<Example
				layout='columns'
				note='A group of options inside a Field takes from it its name, its hint, its error and whether it is required: it needs no legend.'
				title='Groups inside a Field'
			>
				<Field
					error={kind ? undefined : 'Choose a kind of visit'}
					hint='It can be changed later'
					label='Kind of visit'
					required
				>
					<RadioGroup
						name='kind'
						onValueChange={setKind}
						options={KINDS}
						value={kind}
					/>
				</Field>
				<Field
					error={score === null ? 'Rate the visit' : undefined}
					label='Care received'
					required
				>
					<Rating
						name='score'
						onValueChange={setScore}
						value={score}
					/>
				</Field>
			</Example>

			<Example
				layout='columns'
				note='A password: the button of the field shows it and hides it again; it warns when Caps Lock is on.'
				title='PasswordInput'
			>
				<Field label='Password' required>
					<PasswordInput name='password' />
				</Field>
				<Field hint='At least 12 characters' label='New password'>
					<PasswordInput
						autoComplete='new-password'
						minLength={12}
						name='newPassword'
					/>
				</Field>
			</Example>

			<Example
				note='The controls work without state inside a native form: here it is read with FormData on submit.'
				title='In a form'
			>
				<DemoForm />
			</Example>
		</>
	);
};
