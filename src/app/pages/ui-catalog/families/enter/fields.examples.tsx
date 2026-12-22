import {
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
	TagsInput,
	Textarea,
	useLocale,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';
import styles from './fields.examples.module.css';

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

const REGIONS = [
	{ label: 'North America', value: 'NA' },
	{ label: 'Latin America', value: 'LA' },
	{ label: 'Europe', value: 'EU' },
	{ label: 'Asia-Pacific', value: 'AP' },
	{ disabled: true, label: 'Antarctica (no coverage)', value: 'AQ' },
];

const RUT_STATUS = {
	invalid: 'not valid',
	valid: 'valid',
	empty: 'empty',
	incomplete: 'incomplete',
	text: 'not a RUT',
} as const satisfies Record<RutStatus, string>;

/** The limits of the amount of the demo, in the currency of the app. */
const INCOME = { max: 5_000_000, min: 1000 } as const;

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

export const FieldExample = () => {
	const [email, setEmail] = useState('anna@');
	const [query, setQuery] = useState('');

	return (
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
	);
};

export const LabelExample = () => (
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
);

export const SizesExample = () => (
	<Example
		layout='columns'
		note='One height per size, the same for Input, Select and the domain fields.'
		title='Sizes'
	>
		<Field label='Small (30 px)'>
			<Input placeholder='sm' size='sm' />
		</Field>
		<Field label='Medium (36 px)'>
			<Input placeholder='md' />
		</Field>
		<Field label='Large (42 px)'>
			<Input placeholder='lg' size='lg' />
		</Field>
	</Example>
);

export const SelectExample = () => (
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
		<Field error='Choose the type of incident' label='Type of incident'>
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
);

export const InputAmountExample = () => {
	const { currency, locale } = useLocale();

	return (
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
				<InputAmount max={INCOME.max} min={INCOME.min} name='income' />
			</Field>
		</Example>
	);
};

export const NumberInputExample = () => (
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
);

export const TagsInputExample = () => (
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
					tag.length < 3 ? 'Type at least 3 letters' : undefined
				}
			/>
		</Field>
	</Example>
);

export const PinInputExample = () => (
	<Example
		layout='columns'
		note='A box per character: the focus moves on while it is typed, Backspace goes back, a paste or the code the browser reads fills them all. A half-typed code says so when it is left and stops the form.'
		title='PinInput'
	>
		<Field hint='We sent it to your email' label='Verification code'>
			<PinInput name='otp' required />
		</Field>
		<Field label='PIN (hidden)'>
			<PinInput length={4} mask name='pin' />
		</Field>
	</Example>
);

export const DomainFieldsExample = () => {
	const [rut, setRut] = useState<{ status: RutStatus; value: string }>({
		status: 'empty',
		value: '',
	});

	return (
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
					onValueChange={(value, status) => setRut({ status, value })}
				/>
			</Field>
			<p className={styles.status} role='status'>
				Status of the RUT: <strong>{RUT_STATUS[rut.status]}</strong>
			</p>
		</Example>
	);
};

export const FieldGroupsExample = () => {
	const [kind, setKind] = useState<string>();
	const [score, setScore] = useState<number | null>(null);

	return (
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
				<Rating name='score' onValueChange={setScore} value={score} />
			</Field>
		</Example>
	);
};

export const PasswordInputExample = () => (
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
);
