import { SegmentedControl } from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

export const ViewExample = () => {
	const [view, setView] = useState<'cards' | 'table'>('table');

	return (
		<Example
			note='Two to four options as joined buttons, one always chosen: the view of a list, a period. They are native radios: the arrows move and choose.'
			title='SegmentedControl'
		>
			<SegmentedControl
				legend='View of the list'
				onValueChange={setView}
				options={[
					{ icon: 'list', label: 'Table', value: 'table' },
					{ icon: 'document', label: 'Cards', value: 'cards' },
				]}
				value={view}
			/>
			<SegmentedControl
				defaultValue='quarter'
				legend='Period'
				options={[
					{ label: 'Month', value: 'month' },
					{ label: 'Quarter', value: 'quarter' },
					{ label: 'Year', value: 'year' },
				]}
				size='sm'
			/>
			<span role='status'>
				{view === 'table' ? 'Shown as a table' : 'Shown as cards'}
			</span>
		</Example>
	);
};
