import {
	Badge,
	DataGrid,
	EmptyState,
	Tab,
	Tabs,
	TabsList,
	TabsPanel,
} from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

export const TabsExample = () => {
	const [view, setView] = useState('data');

	return (
		<Example
			layout='stack'
			note='Views of one same thing. The list is a single Tab stop: the arrows move and choose.'
			title='Tabs'
		>
			<Tabs onValueChange={setView} value={view}>
				<TabsList label='Record of the employee'>
					<Tab value='data'>Details</Tab>
					<Tab attention count={3} value='reports'>
						Reports
					</Tab>
					<Tab count={12} value='documents'>
						Documents
					</Tab>
					<Tab disabled value='history'>
						History
					</Tab>
				</TabsList>
				<TabsPanel value='data'>
					<DataGrid
						entries={[
							{ label: 'Name', value: 'Anna Schmidt' },
							{
								label: 'Position',
								value: 'Warehouse operator',
							},
						]}
					/>
				</TabsPanel>
				<TabsPanel value='reports'>
					Three reports, <Badge tone='warning'>1 due soon</Badge>
				</TabsPanel>
				<TabsPanel value='documents'>
					<EmptyState compact title='No documents yet' />
				</TabsPanel>
			</Tabs>
		</Example>
	);
};

export const TabsVariantsExample = () => (
	<Example
		layout='stack'
		note='box: a compact change of view inside a surface. vertical: the tabs on one side, with the up and down arrows.'
		title='Tabs: variants'
	>
		<Tabs defaultValue='list' variant='box'>
			<TabsList label='View of the list'>
				<Tab value='list'>List</Tab>
				<Tab value='cards'>Cards</Tab>
				<Tab value='calendar'>Calendar</Tab>
			</TabsList>
			<TabsPanel value='list'>List view</TabsPanel>
			<TabsPanel value='cards'>Card view</TabsPanel>
			<TabsPanel value='calendar'>Calendar view</TabsPanel>
		</Tabs>

		<Tabs defaultValue='profile' orientation='vertical'>
			<TabsList label='Settings'>
				<Tab value='profile'>Profile</Tab>
				<Tab value='notifications'>Notifications</Tab>
				<Tab value='security'>Security</Tab>
			</TabsList>
			<TabsPanel value='profile'>Details of the profile</TabsPanel>
			<TabsPanel value='notifications'>Which notices you get</TabsPanel>
			<TabsPanel value='security'>Sessions and access</TabsPanel>
		</Tabs>
	</Example>
);
