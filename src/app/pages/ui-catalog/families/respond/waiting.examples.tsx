import {
	Button,
	Loading,
	LOADING_WAITS,
	Progress,
	RingProgress,
	Separator,
	Skeleton,
	Spinner,
	SPINNER_VARIANTS,
	useTexts,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';
import styles from './waiting.examples.module.css';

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

export const WaitingExample = () => (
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
);

export const SpinnerVariantsExample = () => (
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
						<Spinner role={undefined} size='md' variant={variant} />
						<Spinner role={undefined} size='lg' variant={variant} />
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
);

export const LoadingExample = () => (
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
);

export const RingProgressExample = () => (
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
		<RingProgress label='Trainings' size='lg' tone='success' value={100} />
	</Example>
);
