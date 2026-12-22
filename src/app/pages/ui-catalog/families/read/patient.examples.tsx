import { Badge, Button, PatientBanner } from '#libs/ui-core';
import { Example } from '../../components/example/Example.tsx';
import styles from './patient.examples.module.css';

/** The notes of a fake episode, for the banner to have something to scroll over. */
const NOTES = [
	'38-year-old patient, warehouse operator, seen for low back pain of sudden onset while lifting a 20 kg box.',
	'On examination: bilateral lumbar paravertebral spasm, negative Lasègue, no neurological deficit.',
	'Partial work rest for 7 days, analgesia and physiotherapy. Follow-up in one week.',
	'Follow-up: the pain is lower (VAS 3/10). Physiotherapy goes on.',
	'Back to work, with advice on posture and active breaks.',
];

export const PatientBannerExample = () => (
	<Example
		layout='stack'
		note='The patient of the screen, always in sight: name, document (with its button to copy it), age, sex, coverage, episode and alerts. It sticks to the top of what scrolls and folds there to one line: scroll the box. The second one is always folded (compact).'
		title='PatientBanner'
	>
		{/* a screen of its own: it scrolls, and the banner sticks and folds in it */}
		<div className={styles.screen}>
			<PatientBanner
				actions={
					<Button size='sm' variant='outlined'>
						Open record
					</Button>
				}
				birthDate='1988-05-14'
				details={[{ label: 'Bed', value: '304-B' }]}
				documentNumber='A12345678'
				episode='EP-0004512'
				flags={[
					{
						kind: 'fall',
						label: 'Fall risk',
						severity: 'moderate',
					},
					{
						detail: 'Contact precautions since December 2.',
						kind: 'isolation',
						label: 'Contact isolation',
						severity: 'moderate',
					},
					{
						detail: 'Anaphylaxis in 2019. Do not give beta-lactams.',
						kind: 'allergy',
						label: 'Penicillin allergy',
						severity: 'high',
					},
					{ kind: 'other', label: 'Organ donor' },
				]}
				insurance='Medicare'
				name='Mary Jane Collins'
				sex='Female'
			/>
			<h3 className={styles.title}>Progress notes</h3>
			{NOTES.map((note) => (
				<p className={styles.note} key={note}>
					{note}
				</p>
			))}
		</div>
		<PatientBanner
			alerts={<Badge tone='info'>Work accident</Badge>}
			birthDate='2026-03-02'
			compact
			documentNumber='B98765432'
			episode='EP-0004533'
			labels={{ region: 'Folded patient' }}
			name='Thomas Edward Reid'
			sex='Male'
			sticky={false}
		/>
	</Example>
);
