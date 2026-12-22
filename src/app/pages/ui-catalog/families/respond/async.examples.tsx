import {
	AsyncSection,
	type AsyncStatus,
	Card,
	DataGrid,
	SegmentedControl,
} from '#libs/ui-core';
import { useState } from 'react';
import { wait } from '../../catalog.fixture.ts';
import { Example } from '../../components/example/Example.tsx';
import styles from './async.examples.module.css';

const STATUSES = [
	{ label: 'Loading', value: 'loading' },
	{ label: 'Error', value: 'error' },
	{ label: 'Empty', value: 'empty' },
	{ label: 'With data', value: 'ready' },
] as const;

const LOADERS = [
	{ label: 'Brand', value: 'brand' },
	{ label: 'Spinner', value: 'spinner' },
	{ label: 'Skeleton', value: 'skeleton' },
] as const;

/**
 * An area that depends on data, in each of its states.
 *
 * @returns example
 */
export const AsyncExample = () => {
	const [status, setStatus] = useState<AsyncStatus>('loading');
	const [loader, setLoader] =
		useState<(typeof LOADERS)[number]['value']>('brand');

	return (
		<Example
			layout='stack'
			note='An area that depends on data: while it loads, a loader in its place; when it failed, the error with «Retry»; when it came empty, an empty state; and only then its content. A reload over what is shown is a LoadingOverlay.'
			title='AsyncSection'
		>
			<div className={styles.controls}>
				<SegmentedControl
					legend='Status'
					onValueChange={setStatus}
					options={STATUSES}
					size='sm'
					value={status}
				/>
				<SegmentedControl
					legend='Loader'
					onValueChange={setLoader}
					options={LOADERS}
					size='sm'
					value={loader}
				/>
			</div>
			<Card title='Sick leave'>
				<AsyncSection
					error={
						status === 'error'
							? new Error('The leaves service does not answer.')
							: undefined
					}
					labels={{
						empty: 'The worker has no leave in force',
						loading: 'Loading leaves',
					}}
					loader={loader}
					onRetry={async () => {
						await wait(900);
						setStatus('ready');
					}}
					status={status}
				>
					<DataGrid
						entries={[
							{ label: 'Folio', value: '2026-0042-7' },
							{ label: 'Worker', value: 'Emma Johnson' },
							{ label: 'Start', value: '12/02/2026' },
							{ label: 'Days', value: '14' },
						]}
					/>
				</AsyncSection>
			</Card>
		</Example>
	);
};
