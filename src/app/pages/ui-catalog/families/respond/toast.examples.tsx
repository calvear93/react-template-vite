import { Button, toast } from '#libs/ui-core';
import { Example } from '../../components/example/Example.tsx';

export const ToastExample = () => (
	<Example
		note='A brief confirmation that goes away by itself. The count stops while the pointer or the focus is on it. What must be read is an Alert.'
		title='toast'
	>
		<Button
			onClick={() => toast('Changes saved', { tone: 'success' })}
			variant='outlined'
		>
			Success
		</Button>
		<Button
			onClick={() =>
				toast('The link was copied', {
					description: 'Valid for 24 hours',
				})
			}
			variant='outlined'
		>
			Information
		</Button>
		<Button
			onClick={() =>
				toast('Your session expires in 5 minutes', {
					duration: 0,
					tone: 'warning',
				})
			}
			variant='outlined'
		>
			Warning (it stays)
		</Button>
		<Button
			onClick={() =>
				toast('It could not be sent', {
					description: 'Check your connection and try again',
					tone: 'danger',
				})
			}
			variant='outlined'
		>
			Error
		</Button>
	</Example>
);
