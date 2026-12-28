import {
	Fragment,
	type KeyboardEvent,
	useEffect,
	useId,
	useRef,
	useState,
} from 'react';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { Modal } from '../../internal/modal/Modal.tsx';
import { moveRovingFocus } from '../../internal/roving-focus.ts';
import { ScrollArea } from '../../internal/scroll-area/ScrollArea.tsx';
import { Button } from '../button/Button.tsx';
import { IconTile } from '../icon-tile/IconTile.tsx';
import { SETTINGS_LANGUAGES } from './settings.languages.ts';
import {
	AccessibilitySettings,
	AppearanceSettings,
} from './settings.panes.tsx';
import { SettingsAbout } from './SettingsAbout.tsx';
import {
	type SettingsDialogProps,
	type SettingsSection,
} from './SettingsDialog.tsx';
import styles from './SettingsDialog.module.css';

const TABS = '[role="tab"]';

/** The categories the kit brings: a section of the app with one of these ids adds to it. */
const OWN: ReadonlySet<string> = new Set([
	'about',
	'accessibility',
	'appearance',
]);

/**
 * The window of a SettingsDialog, whole: its modal, its categories and their
 * options. SettingsDialog loads it on demand and mounts it when it first opens;
 * nothing of the first screen imports it. The modal comes with it: one that was
 * there before its content could not put the focus on the category.
 *
 * @returns the window of the settings
 */
export const SettingsWindow = ({
	about,
	className,
	defaultSection,
	labels,
	languages = SETTINGS_LANGUAGES,
	onOpenChange,
	open,
	sections = [],
	target,
}: SettingsDialogProps) => {
	const id = useId();
	const texts = { ...useTexts().settings, ...defined(labels) };
	const tab = useRef<HTMLButtonElement>(null);
	const panelId = `${id}-panel`;
	// a section of the app named as one of the kit's adds to it: it is not listed apart
	const extra = (own: string) =>
		sections
			.filter((section) => section.id === own)
			.map((section) => (
				<Fragment key={section.id}>{section.content}</Fragment>
			));
	const all: readonly SettingsSection[] = [
		{
			id: 'appearance',
			description: texts.appearanceHint,
			icon: 'sun',
			label: texts.appearance,
			tile: 'orange',
			content: (
				<>
					<AppearanceSettings languages={languages} texts={texts} />
					{extra('appearance')}
				</>
			),
		},
		{
			id: 'accessibility',
			description: texts.accessibilityHint,
			icon: 'contrast',
			label: texts.accessibility,
			tile: 'blue',
			content: (
				<>
					<AccessibilitySettings texts={texts} />
					{extra('accessibility')}
				</>
			),
		},
		...sections.filter((section) => !OWN.has(section.id)),
		...(about
			? [
					{
						id: 'about',
						description: texts.aboutHint,
						icon: 'info' as const,
						label: texts.about,
						tile: 'graphite' as const,
						content: (
							<>
								<SettingsAbout about={about} texts={texts} />
								{extra('about')}
							</>
						),
					},
				]
			: []),
	];
	const [chosen, setChosen] = useState(defaultSection);
	const current = all.find((section) => section.id === chosen) ?? all[0];

	// the option that was asked for is brought in sight, once its category is drawn
	useEffect(() => {
		if (!open || target === undefined) return;

		const frame = requestAnimationFrame(() => {
			const option = [
				...(document
					.getElementById(panelId)
					?.querySelectorAll<HTMLElement>('[data-setting]') ?? []),
			].find((element) => element.dataset.setting === target);

			if (!option) return;

			option.scrollIntoView({ block: 'center' });
			option.dataset.found = '';
		});

		return () => cancelAnimationFrame(frame);
	}, [open, panelId, target]);

	const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
		const container = event.currentTarget.closest('[role="tablist"]');
		// a column on a wide screen, a row on a narrow one: either pair of arrows moves
		const next =
			moveRovingFocus(event, {
				container,
				orientation: 'vertical',
				selector: TABS,
			}) ??
			moveRovingFocus(event, {
				container,
				orientation: 'horizontal',
				selector: TABS,
			});

		if (next?.dataset.section !== undefined)
			setChosen(next.dataset.section);
	};

	return (
		<Modal
			aria-labelledby={`${id}-title`}
			initialFocus={tab}
			onOpenChange={onOpenChange}
			open={open}
		>
			<div className={cx(styles.window, className)}>
				<div className={styles.sidebar}>
					<h2 className={styles.title} id={`${id}-title`}>
						{texts.title}
					</h2>
					<div
						aria-label={texts.sections}
						aria-orientation='vertical'
						className={styles.tabs}
						role='tablist'
					>
						{all.map((section) => (
							<button
								aria-controls={panelId}
								aria-selected={section === current}
								className={styles.tab}
								data-section={section.id}
								id={`${id}-tab-${section.id}`}
								key={section.id}
								onClick={() => setChosen(section.id)}
								onKeyDown={handleKeyDown}
								ref={section === current ? tab : undefined}
								role='tab'
								tabIndex={section === current ? 0 : -1}
								type='button'
							>
								{section.tile ? (
									<IconTile
										color={section.tile}
										icon={section.icon}
										// the chosen one is on the color of the app: a tint would not be seen
										variant={
											section === current
												? 'solid'
												: 'soft'
										}
									/>
								) : (
									<Icon name={section.icon} size='sm' />
								)}
								<span>{section.label}</span>
							</button>
						))}
					</div>
				</div>

				<div className={styles.body}>
					{/* keyed: another category comes in afresh, from its top */}
					<ScrollArea
						aria-labelledby={`${id}-tab-${current.id}`}
						className={styles.panel}
						id={panelId}
						key={current.id}
						role='tabpanel'
					>
						<div className={styles.pane}>
							<header className={styles.header}>
								<h3 className={styles.heading}>
									{current.label}
								</h3>
								{current.description && (
									<p className={styles.description}>
										{current.description}
									</p>
								)}
							</header>
							{current.content}
						</div>
					</ScrollArea>

					<div className={styles.footer}>
						<Button onClick={() => onOpenChange(false)}>
							{texts.done}
						</Button>
					</div>
				</div>

				<button
					aria-label={texts.close}
					className={styles.close}
					onClick={() => onOpenChange(false)}
					type='button'
				>
					<Icon name='close' size='sm' />
				</button>
			</div>
		</Modal>
	);
};
