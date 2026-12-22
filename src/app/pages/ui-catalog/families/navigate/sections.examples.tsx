import {
	Card,
	DataGrid,
	Field,
	Input,
	InputPhone,
	SectionNav,
	Textarea,
} from '#libs/ui-core';
import { Example } from '../../components/example/Example.tsx';
import styles from './sections.examples.module.css';

const SECTIONS = [
	{ id: 'flow-worker', label: 'Worker', state: 'complete' },
	{ id: 'flow-accident', label: 'Accident', state: 'error' },
	{ id: 'flow-witnesses', label: 'Witnesses' },
	{ id: 'flow-documents', label: 'Documents', state: 'disabled' },
] as const;

/**
 * Shortcuts to the sections of a long form.
 *
 * @returns example
 */
export const SectionNavExample = () => (
	<Example
		layout='stack'
		note='Shortcuts to the sections of a long form: it marks the one being read while scrolling, shows and says the state of each one, and goes to a section with a smooth scroll (at once with reduced motion). Under 900 px it is a row of chips.'
		title='SectionNav'
	>
		<div className={styles.scroller}>
			<div className={styles.longForm}>
				<SectionNav items={SECTIONS} label='Sections of the report' />
				<div className={styles.sections}>
					<Card id='flow-worker' title='Worker'>
						<DataGrid
							entries={[
								{ label: 'Name', value: 'Emma Johnson' },
								{
									label: 'Email',
									value: 'emma.johnson@company.com',
								},
								{
									label: 'Company',
									value: 'Northwind Logistics',
								},
							]}
						/>
					</Card>
					<Card id='flow-accident' title='Accident'>
						<div className={styles.fields}>
							<Field
								error='Say where the accident happened'
								label='Place'
								required
							>
								<Input />
							</Field>
							<Field label='Description'>
								<Textarea rows={6} />
							</Field>
						</div>
					</Card>
					<Card id='flow-witnesses' title='Witnesses'>
						<div className={styles.fields}>
							<Field label='Name of the witness'>
								<Input defaultValue='Liam Smith' />
							</Field>
							<Field label='Phone of the witness'>
								<InputPhone
									defaultValue='5551234567'
									maxLength={10}
									prefix='+1'
								/>
							</Field>
							<Field label='Account'>
								<Textarea rows={6} />
							</Field>
						</div>
					</Card>
					<Card id='flow-documents' title='Documents'>
						<p className={styles.muted}>
							Available once the accident is complete.
						</p>
					</Card>
				</div>
			</div>
		</div>
	</Example>
);
