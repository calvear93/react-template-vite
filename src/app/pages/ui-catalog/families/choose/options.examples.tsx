import {
	Checkbox,
	Field,
	Input,
	RadioGroup,
	Rating,
	Select,
	Slider,
	Switch,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

const PRIORITIES = [
	{
		label: 'Standard · delivered and installed with every item of the order',
		value: 'NORM',
	},
	{ label: 'Express', value: 'EXP' },
	{ label: 'Pickup', value: 'PICK' },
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

export const OneLineSelectExample = () => (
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
);

export const SliderExample = () => (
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
);

export const RatingExample = () => (
	<Example
		note='Stars that are native radios: a press or the arrows choose, and the name of the value is written beside them. readOnly shows a score, decimals included.'
		title='Rating'
	>
		<Rating
			legend='How was the service?'
			name='score'
			valueLabels={['Very bad', 'Bad', 'Fair', 'Good', 'Very good']}
		/>
		<Rating legend='Average satisfaction' readOnly value={4.3} />
	</Example>
);

export const CheckboxExample = () => (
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
);

export const RadioGroupExample = () => {
	const [role, setRole] = useState<(typeof ROLES)[number]['value']>('editor');

	return (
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
	);
};

export const SwitchExample = () => (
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
);

export const SliderRangeExample = () => (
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
);
