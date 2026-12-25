import { type ReactNode } from 'react';
import { type DateInput, formatDateTime } from '../../format/date.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { CopyButton } from '../copy-button/CopyButton.tsx';
import { DataGrid } from '../data-grid/DataGrid.tsx';
import styles from './SettingsDialog.module.css';

/** What an application says of itself in «About». */
export interface SettingsAboutInfo {
	/** The name of the application. */
	name: string;
	/** One line: what it is for. */
	description?: string;
	/** More lines, after the kit's; copied too, so never something of the person. */
	details?: readonly { label: string; value: string }[];
	/** Where it runs: the usual ones (`local`, `dev`, `prod`…) are named, another one shows as it is. */
	environment?: string;
	/** Its mark, over its name (its logo, with an empty `alt`). */
	mark?: ReactNode;
	/** The page shown, only copied: its pattern (`/people/:id`), as an address may name a person. */
	page?: string;
	/** When this release was built. */
	publishedAt?: DateInput;
	version?: string;
}

/**
 * The category «About» of a SettingsDialog: what application this is and which
 * release of it. Its button copies all of it with the page and the browser, for
 * whoever gives support, and nothing of the person.
 *
 * @returns what the application says of itself
 */
export const SettingsAbout = ({
	about,
	texts,
}: {
	about: SettingsAboutInfo;
	texts: UiTexts['settings'];
}) => {
	const { environment, publishedAt } = about;
	const names: Record<string, string | undefined> = texts.environments;
	const rows = [
		{ label: texts.version, value: about.version },
		{
			label: texts.environment,
			value: environment && (names[environment] ?? environment),
		},
		{
			label: texts.published,
			value: publishedAt && formatDateTime(publishedAt),
		},
		...(about.details ?? []),
	].filter(({ value }) => value);
	const report = [
		{ label: texts.application, value: about.name },
		...rows,
		{ label: texts.page, value: about.page },
		{ label: texts.browser, value: navigator.userAgent },
	]
		.filter(({ value }) => value)
		.map(({ label, value }) => `${label}: ${value}`)
		.join('\n');

	return (
		<div className={styles.about}>
			<div className={styles.app}>
				{about.mark && (
					<span className={styles.appMark}>{about.mark}</span>
				)}
				<p className={styles.appName}>{about.name}</p>
				{about.description && (
					<p className={styles.description}>{about.description}</p>
				)}
			</div>
			{rows.length > 0 && <DataGrid entries={rows} />}
			<CopyButton
				iconOnly={false}
				labels={{ copy: texts.copyAbout }}
				size='md'
				value={report}
				variant='outlined'
			/>
		</div>
	);
};
