import { Button, Field, FormDialog, Input, Select, toast } from '#libs/ui-core';
import { useState } from 'react';
import { wait } from '../../catalog.fixture.ts';
import { Example } from '../../components/example/Example.tsx';

export const FormDialogExample = () => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<Example
			note='A form that saves: while it saves it cannot be closed; if it fails, the error shows inside and nothing typed is lost.'
			title='FormDialog'
		>
			<Button icon='plus' onClick={() => setIsOpen(true)}>
				Add employee
			</Button>
			<FormDialog
				description='Type “error” as the name to see a save that fails.'
				errorTitle='The employee was not added'
				onOpenChange={setIsOpen}
				onSubmit={async (data) => {
					await wait(900);

					if (data.get('name') === 'error')
						throw new Error(
							'That email is already registered in another company.',
						);

					toast('Employee added', {
						description: String(data.get('name')),
						tone: 'success',
					});
				}}
				open={isOpen}
				submitLabel='Add employee'
				title='Add employee'
			>
				<Field label='Name' required>
					<Input name='name' required />
				</Field>
				<Field label='Email'>
					<Input name='email' type='email' />
				</Field>
				<Field label='Role'>
					<Select
						name='role'
						options={[
							{ label: 'Viewer', value: 'reader' },
							{ label: 'Editor', value: 'editor' },
						]}
					/>
				</Field>
			</FormDialog>
		</Example>
	);
};
