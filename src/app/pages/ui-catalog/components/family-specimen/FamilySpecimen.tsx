import {
	Alert,
	Avatar,
	Badge,
	Breadcrumb,
	Button,
	Checkbox,
	Chip,
	Field,
	Input,
	Pagination,
	Progress,
	SegmentedControl,
	Sparkline,
	Stepper,
	Switch,
} from '#libs/ui-core';
import { type ComponentType } from 'react';
import { type CatalogFamilyId } from '../../catalog.families.ts';
import styles from './FamilySpecimen.module.css';

const COLORS = [
	'primary-fill',
	'info-base',
	'success-base',
	'warning-base',
	'danger-base',
	'foreground',
] as const;

const noop = () => undefined;

/** A few pieces of each family, light ones: the gallery does not load a table or a calendar. */
const SPECIMENS: Record<CatalogFamilyId, ComponentType> = {
	act: () => (
		<>
			<Button icon='check'>Approve</Button>
			<Button variant='outlined'>Edit</Button>
		</>
	),
	analyze: () => (
		<>
			<strong className={styles.figure}>1,290</strong>
			<Sparkline
				label='Reports by month'
				values={[1240, 1198, 1275, 1402, 1330, 1290]}
			/>
		</>
	),
	ask: () => (
		<div className={styles.question}>
			<strong>Leave without saving?</strong>
			<span className={styles.answers}>
				<Button size='sm' variant='ghost'>
					Keep editing
				</Button>
				<Button size='sm' variant='destructive'>
					Leave
				</Button>
			</span>
		</div>
	),
	choose: () => (
		<>
			<Switch defaultChecked>Notices</Switch>
			<Checkbox defaultChecked>Weekly</Checkbox>
		</>
	),
	compose: () => (
		<Stepper
			current={1}
			orientation='vertical'
			steps={[
				{ state: 'done', title: 'Details' },
				{ title: 'Documents' },
			]}
		/>
	),
	enter: () => (
		<Field className={styles.wide} label='Name'>
			<Input defaultValue='Anna Schmidt' />
		</Field>
	),
	foundations: () => (
		<>
			<span className={styles.letters}>Aa</span>
			<span className={styles.colors}>
				{COLORS.map((color) => (
					<span
						className={styles.color}
						key={color}
						style={{ backgroundColor: `var(--ui-color-${color})` }}
					/>
				))}
			</span>
		</>
	),
	navigate: () => (
		<div className={`${styles.stack}  ${styles.centered}`}>
			<Breadcrumb
				items={[{ href: '/', label: 'Home' }, { label: 'Reports' }]}
			/>
			<Pagination onPageChange={noop} page={2} pages={5} />
		</div>
	),
	read: () => (
		<>
			<Avatar name='Anna Schmidt' />
			<Badge dot tone='success'>
				Active
			</Badge>
			<Chip count={12}>Pending</Chip>
		</>
	),
	respond: () => (
		<div className={styles.stack}>
			<Alert title='Changes saved' tone='success' />
			<Progress label='Sending' value={60} />
		</div>
	),
	schedule: () => (
		<SegmentedControl
			defaultValue='tue'
			legend='Day'
			options={[
				{ label: 'Mon 7', value: 'mon' },
				{ label: 'Tue 8', value: 'tue' },
				{ label: 'Wed 9', value: 'wed' },
			]}
		/>
	),
};

/**
 * What a family looks like, drawn with its own components. A picture for who sees it:
 * it takes no focus and assistive technology skips it.
 *
 * @returns specimen of a family
 */
export const FamilySpecimen = ({ family }: FamilySpecimenProps) => {
	const Specimen = SPECIMENS[family];

	return (
		<div aria-hidden className={styles.stage} inert>
			<Specimen />
		</div>
	);
};

export interface FamilySpecimenProps {
	family: CatalogFamilyId;
}
