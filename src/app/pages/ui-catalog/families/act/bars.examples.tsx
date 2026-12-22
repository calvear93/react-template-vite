import {
	ActionBar,
	Button,
	Card,
	CountdownButton,
	DatePicker,
	Field,
	Input,
	Textarea,
	toast,
} from '#libs/ui-core';
import { wait } from '../../catalog.fixture.ts';
import { Example } from '../../components/example/Example.tsx';
import styles from './bars.examples.module.css';

/**
 * The wait of an action that cannot be repeated yet.
 *
 * @returns example
 */
export const CountdownExample = () => (
	<Example
		note='An action that has to wait before it can be repeated: its text counts the time and it does nothing meanwhile, but it keeps the focus. A press runs the action and waits again. It is announced when the wait starts and ends, not every second.'
		title='CountdownButton'
	>
		<CountdownButton
			labels={{ waiting: (time) => `Resend in ${time}` }}
			onClick={async () => {
				await wait(700);
				toast('Code sent again', {
					description: 'To +1 555 123 4567',
					tone: 'success',
				});
			}}
			seconds={30}
			variant='outlined'
		>
			Resend code
		</CountdownButton>
		<CountdownButton
			autoStart={false}
			icon='phone'
			labels={{ waiting: (time) => `Call again in ${time}` }}
			onClick={() => toast('Calling Emma Johnson')}
			seconds={10}
		>
			Call
		</CountdownButton>
	</Example>
);

/**
 * The actions of a form, stuck to the bottom of what scrolls it.
 *
 * @returns example
 */
export const ActionBarExample = () => (
	<Example
		layout='stack'
		note='The actions of a page or a form: the main ones at the end, the secondary ones at the start and a short status between them. It stays at the bottom of what scrolls and casts a shadow only when there is content under it. On narrow screens it stacks.'
		title='ActionBar'
	>
		<div className={styles.scroller}>
			<Card title='Accident report'>
				<div className={styles.fields}>
					<Field label='Email of the worker'>
						<Input name='email' type='email' />
					</Field>
					<Field label='Date of the accident'>
						<DatePicker name='date' />
					</Field>
					<Field label='Place'>
						<Input defaultValue='Central warehouse, dock 3' />
					</Field>
					<Field label='Description'>
						<Textarea
							defaultValue='While lifting a box from the shelf, the worker felt a pull in the lower back.'
							rows={10}
						/>
					</Field>
				</div>
			</Card>
			<ActionBar
				secondary={<Button variant='ghost'>Cancel</Button>}
				status='Unsaved changes'
			>
				<Button variant='outlined'>Save draft</Button>
				<Button icon='send'>Send the report</Button>
			</ActionBar>
		</div>
	</Example>
);
