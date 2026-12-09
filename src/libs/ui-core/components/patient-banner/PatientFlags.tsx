import { useLocale } from '../../format/locale.hook.ts';
import { byLocale } from '../../format/locale.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { Icon } from '../../icon/Icon.tsx';
import { plural } from '../../internal/plural.ts';
import { HoverCard } from '../hover-card/HoverCard.tsx';
import { Popover } from '../popover/Popover.tsx';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import {
	FLAG_ICONS,
	type PatientFlag,
	SEVERITY_TONES,
	sortFlags,
} from './patient-banner.model.ts';
import { usePatientFlags } from './patient-flags.hook.ts';
import styles from './PatientBanner.module.css';

type Texts = UiTexts['patientBanner'];

/** Several labels in one sentence, as the language of the kit lists them. */
const listFormat = byLocale(
	(locale) => new Intl.ListFormat(locale, { type: 'conjunction' }),
);

/** The severity of a flag in words, when it has one. */
const severityOf = ({ severity }: PatientFlag, texts: Texts) => {
	if (severity === 'high') return texts.severityHigh;
	if (severity === 'moderate') return texts.severityModerate;

	return severity && texts.severityLow;
};

/** What every drawing of a flag carries: its kind and its tone, for the styles. */
const markOf = ({ kind, severity }: PatientFlag) => ({
	className: styles.flag,
	'data-kind': kind,
	'data-tone': severity ? SEVERITY_TONES[severity] : 'neutral',
});

/**
 * The inside of a flag: its icon, its label, and its severity for assistive
 * technology (`severity`, left out where it is written next to the flag).
 *
 * @returns icon and label
 */
const FlagContent = ({
	flag,
	severity,
}: {
	flag: PatientFlag;
	severity?: string;
}) => (
	<>
		<Icon name={FLAG_ICONS[flag.kind]} size='xs' />
		<span className={styles.flagLabel} data-label=''>
			{flag.label}
		</span>
		{severity && <VisuallyHidden> ({severity})</VisuallyHidden>}
	</>
);

/**
 * A flag in the line: plain text, or with a `detail` a button whose card shows
 * it on hover, on focus and on a tap.
 *
 * @returns flag
 */
const Flag = ({ flag, texts }: { flag: PatientFlag; texts: Texts }) => {
	const severity = severityOf(flag, texts);

	if (!flag.detail)
		return (
			<span {...markOf(flag)}>
				<FlagContent flag={flag} severity={severity} />
			</span>
		);

	return (
		<HoverCard
			className={styles.flagCard}
			content={
				<>
					<strong>{flag.label}</strong>
					{severity && (
						<span className={styles.severity}>{severity}</span>
					)}
					<div>{flag.detail}</div>
				</>
			}
			openOnTap
		>
			<button type='button' {...markOf(flag)}>
				<FlagContent flag={flag} severity={severity} />
			</button>
		</HoverCard>
	);
};

/**
 * The clinical alerts of a PatientBanner, from data: a list in the order of
 * `sortFlags`, each flag with the icon of its kind, its label and its severity.
 * Folded to one line, the flags that do not fit wait behind a count («+2») that
 * opens them, their detail written out.
 *
 * @returns list of flags
 */
export const PatientFlags = ({
	flags,
	isCompact,
	texts,
}: PatientFlagsProps) => {
	const sorted = sortFlags(flags);
	const { list, visible } = usePatientFlags({
		count: sorted.length,
		isCompact,
	});
	const { locale } = useLocale();
	const rest = sorted.slice(visible);
	const more = plural(rest.length, ...texts.moreFlags, locale);

	return (
		<ul aria-label={texts.flags} className={styles.flags} ref={list}>
			{sorted.map((flag, index) => (
				// flags have no id, and two may say the same: their place in the order is their key
				<li
					className={styles.flagItem}
					data-flag=''
					data-kind={flag.kind}
					data-overflow={index >= visible ? '' : undefined}
					data-severity={flag.severity}
					key={index}
				>
					<Flag flag={flag} texts={texts} />
				</li>
			))}

			{rest.length > 0 && (
				<li className={styles.flagItem} data-more=''>
					<Popover
						align='end'
						label={`+${rest.length} ${more}`}
						renderTrigger={(trigger) => (
							<button
								{...trigger}
								className={styles.more}
								type='button'
							>
								+{rest.length}
								<VisuallyHidden>
									{' '}
									{more}:{' '}
									{listFormat(locale).format(
										rest.map(({ label }) => label),
									)}
								</VisuallyHidden>
							</button>
						)}
					>
						<ul className={styles.rest}>
							{rest.map((flag, index) => (
								<li className={styles.restItem} key={index}>
									<span {...markOf(flag)}>
										<FlagContent flag={flag} />
									</span>
									{flag.severity && (
										<span className={styles.severity}>
											{severityOf(flag, texts)}
										</span>
									)}
									{flag.detail && (
										<div className={styles.restDetail}>
											{flag.detail}
										</div>
									)}
								</li>
							))}
						</ul>
					</Popover>
				</li>
			)}
		</ul>
	);
};

export interface PatientFlagsProps {
	flags: readonly PatientFlag[];
	/** Folded to one line: the flags that do not fit go behind the count. */
	isCompact: boolean;
	texts: Texts;
}
