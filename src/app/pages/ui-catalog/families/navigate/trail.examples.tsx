import { Breadcrumb, Pagination, Stepper } from '#libs/ui-core';
import { useState } from 'react';
import { Example } from '../../components/example/Example.tsx';

const STEPS = [
	{ state: 'done', title: 'Details of the employee' },
	{ description: 'What happened, where and when', title: 'Description' },
	{ title: 'Documents' },
	{ title: 'Review and submit' },
] as const;

export const BreadcrumbExample = () => (
	<Example
		note='The way back: each level links to its own; the last one is the current page.'
		title='Breadcrumb'
	>
		<Breadcrumb
			items={[
				{ href: '/', label: 'Home' },
				{ href: '/ui', label: 'UI catalog' },
				{ label: 'Navigate' },
			]}
		/>
	</Example>
);

export const StepperExample = () => (
	<Example
		layout='stack'
		note='The steps of a process. The progress is said in words, not only by color or position.'
		title='Stepper'
	>
		<Stepper current={1} steps={STEPS} />
		<Stepper compact current={2} steps={STEPS} />
		<Stepper current={1} orientation='vertical' steps={STEPS} />
	</Example>
);

export const PaginationExample = () => {
	const [page, setPage] = useState(5);

	return (
		<Example
			layout='stack'
			note='At the ends the controls are disabled, they never go away. brief says the position in words; edges adds the first and the last page.'
			title='Pagination'
		>
			<Pagination onPageChange={setPage} page={page} pages={9} />
			<Pagination edges onPageChange={setPage} page={page} pages={9} />
			<Pagination brief onPageChange={setPage} page={page} pages={9} />
		</Example>
	);
};
