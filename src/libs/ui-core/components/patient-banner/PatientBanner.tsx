import { type ComponentProps, type ReactNode, useId } from 'react';
import { todayIso } from '../../format/iso-date.ts';
import { useLocale } from '../../format/locale.hook.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { counted } from '../../internal/counted.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { Avatar } from '../avatar/Avatar.tsx';
import { CopyButton } from '../copy-button/CopyButton.tsx';
import { usePatientBanner } from './patient-banner.hook.ts';
import { ageOf } from './patient-banner.model.ts';
import styles from './PatientBanner.module.css';

/** A fact of the banner: its name and its value; `secondary` ones are left out when folded. */
interface Fact {
	key: string;
	label: ReactNode;
	value: ReactNode;
	secondary?: boolean;
}

/**
 * The facts of the banner, in their order, the ones without a value left out.
 *
 * @param values - what the banner was given (the document already drawn with its button)
 * @param texts - the texts of the banner
 * @param locale - the locale of the page
 *
 * @returns the facts to list
 */
const factsOf = (
	{
		age,
		details = [],
		documentNumber,
		episode,
		insurance,
		sex,
	}: {
		age: ReturnType<typeof ageOf>;
		details: PatientBannerProps['details'];
		documentNumber: ReactNode;
		episode: ReactNode;
		insurance: ReactNode;
		sex: ReactNode;
	},
	texts: UiTexts['patientBanner'],
	locale: string,
): Fact[] => {
	const ageText =
		age &&
		(age.years > 0
			? counted(texts.years, age.years, locale)
			: counted(texts.months, age.months, locale));
	const facts: (Fact | false)[] = [
		Boolean(documentNumber) && {
			key: 'document',
			label: texts.document,
			value: documentNumber,
		},
		Boolean(ageText) && { key: 'age', label: texts.age, value: ageText },
		Boolean(sex) && { key: 'sex', label: texts.sex, value: sex },
		Boolean(insurance) && {
			key: 'insurance',
			label: texts.insurance,
			secondary: true,
			value: insurance,
		},
		Boolean(episode) && {
			key: 'episode',
			label: texts.episode,
			secondary: true,
			value: episode,
		},
		...details.map((detail, index) => ({
			key: `detail-${index}`,
			secondary: true,
			...detail,
		})),
	];

	return facts.filter((fact) => fact !== false);
};

/**
 * The patient of a clinical screen, always in sight: the name, the identity
 * document (with a button that copies it as it travels), the age from the date
 * of birth, the sex, the coverage and the episode, then the alerts of the
 * patient (`Badge`s: «Allergies», «Fall risk») and the actions of the screen.
 *
 * It sticks to the top of what scrolls (the content of the AppShell, under its
 * header) and, once stuck, folds to one line: name, document, age, sex and the alerts.
 * The same elements stay in the page either way, so a folded banner keeps the
 * focus and what assistive technology reads. `sticky={false}` keeps it in place;
 * `compact` decides the fold from outside.
 *
 * @example
 * ```tsx
 * <PatientBanner
 *   name='Mary Jane Collins' documentNumber='A1234567' birthDate='1988-05-14'
 *   sex='Female' insurance='Medicare' episode='EP-0004512'
 *   alerts={<Badge tone='danger' dot>Allergies</Badge>}
 *   actions={<Button variant='outlined' size='sm' href='/record'>Open record</Button>}
 * />
 * ```
 *
 * @returns patient banner
 */
export const PatientBanner = ({
	actions,
	alerts,
	birthDate,
	className,
	compact,
	details,
	documentNumber,
	episode,
	formatDocument = (value) => value,
	insurance,
	labels,
	name,
	photo,
	ref,
	sex,
	sticky = true,
	today,
	...props
}: PatientBannerProps) => {
	const nameId = useId();
	const { locale } = useLocale();
	const texts = { ...useTexts().patientBanner, ...defined(labels) };
	const { banner, isCompact } = usePatientBanner({ compact, sticky });
	const facts = factsOf(
		{
			age: birthDate ? ageOf(birthDate, today ?? todayIso()) : undefined,
			details,
			episode,
			insurance,
			sex,
			documentNumber: documentNumber && (
				<span className={styles.document}>
					{formatDocument(documentNumber)}
					<CopyButton
						className={styles.copy}
						labels={{ copy: texts.copyDocument }}
						value={documentNumber}
					/>
				</span>
			),
		},
		texts,
		locale,
	);

	return (
		<section
			aria-label={texts.region}
			className={cx(styles.root, className)}
			data-compact={isCompact}
			data-sticky={sticky ? '' : undefined}
			ref={mergeRefs(banner, ref)}
			{...props}
		>
			<Avatar
				className={styles.avatar}
				name={name}
				size={isCompact ? 'sm' : 'lg'}
				src={photo}
			/>

			<div className={styles.identity}>
				<p className={styles.name} id={nameId}>
					{name}
				</p>

				{facts.length > 0 && (
					<dl aria-labelledby={nameId} className={styles.facts}>
						{facts.map(({ key, label, secondary, value }) => (
							<div
								className={styles.fact}
								data-secondary={secondary ? '' : undefined}
								key={key}
							>
								<dt className={styles.label}>{label}</dt>
								<dd className={styles.value}>{value}</dd>
							</div>
						))}
					</dl>
				)}
			</div>

			{alerts && (
				<div
					aria-label={texts.alerts}
					className={styles.alerts}
					role='group'
				>
					{alerts}
				</div>
			)}

			{actions && <div className={styles.actions}>{actions}</div>}
		</section>
	);
};

export interface PatientBannerProps extends Omit<
	ComponentProps<'section'>,
	'children'
> {
	/** The full name of the patient. */
	name: string;
	/** The actions of the screen about the patient (buttons, a menu). */
	actions?: ReactNode;
	/** The alerts of the patient: `Badge`s («Allergies», «Fall risk»). */
	alerts?: ReactNode;
	/** The date of birth, YYYY-MM-DD: the age is counted from it. */
	birthDate?: string;
	/** Folded to one line (`true`) or whole (`false`), whatever the scroll. Default: folded once stuck. */
	compact?: boolean;
	/** More facts after the episode (a bed, a centre); left out when folded. */
	details?: readonly { label: ReactNode; value: ReactNode }[];
	/** The identity document of the patient, as it travels: shown through `formatDocument`, copied as it is. */
	documentNumber?: string;
	/** The episode or admission number. */
	episode?: ReactNode;
	/** The health coverage or plan («Medicare», «Blue Cross PPO»). */
	insurance?: ReactNode;
	labels?: Partial<UiTexts['patientBanner']>;
	/** The URL of the patient's photo, over the initials. */
	photo?: string;
	/** The sex, as the record says it. */
	sex?: ReactNode;
	/** Sticks to the top of what scrolls and folds there (default). */
	sticky?: boolean;
	/** The day the age is counted to, YYYY-MM-DD. Default: today in the app's time zone. */
	today?: string;
	/** How the document is shown (`formatRut` for a Chilean RUT). Default: as it is. */
	formatDocument?: (value: string) => ReactNode;
}
