import { Button, Checkbox, Field, Input, InputAmount } from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';
import styles from './form.examples.module.css';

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

export const NativeFormExample = () => (
	<Example
		note='The controls work without state inside a native form: here it is read with FormData on submit.'
		title='In a form'
	>
		<DemoForm />
	</Example>
);
