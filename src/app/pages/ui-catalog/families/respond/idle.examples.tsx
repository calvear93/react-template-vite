import { Button, IdleWarning, toast } from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

/** A short session to show the warning: it ends 20 s after the last activity, warned at 5 s. */
const DEMO_TIMEOUT = 20_000;

const DEMO_WARN = 15_000;

export const IdleWarningExample = () => {
	const [isIdleRunning, setIsIdleRunning] = useState(false);

	return (
		<Example
			note='The warning before a session closes for inactivity, with its countdown. In the demonstration the session lasts 20 seconds without activity and warns at 5: start it and leave the mouse and the keyboard alone.'
			title='IdleWarning'
		>
			<Button
				onClick={() => setIsIdleRunning(!isIdleRunning)}
				variant={isIdleRunning ? 'outlined' : 'solid'}
			>
				{isIdleRunning
					? 'Stop the demonstration'
					: 'Start the demonstration'}
			</Button>
			<IdleWarning
				// a channel of its own: the demonstration never warns a real session
				channel='ui.catalog.idle'
				disabled={!isIdleRunning}
				onSignOut={() => {
					setIsIdleRunning(false);
					toast('Session closed by the person (example)');
				}}
				onTimeout={() => {
					setIsIdleRunning(false);
					toast('Session closed for inactivity (example)', {
						tone: 'warning',
					});
				}}
				timeout={DEMO_TIMEOUT}
				warnBefore={DEMO_WARN}
			/>
		</Example>
	);
};
