import {
	type ComponentProps,
	type CSSProperties,
	type ReactNode,
	useEffect,
	useRef,
} from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { counted } from '../../internal/counted.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { useSectionNav } from './section-nav.hook.ts';
import styles from './SectionNav.module.css';

/** How a section is. */
export type SectionState =
	'complete' | 'disabled' | 'error' | 'incomplete' | 'optional';

/** One section of the page the nav goes to. */
export interface SectionNavItem {
	/** The `id` of the section on the page. */
	id: string;
	label: ReactNode;
	/** How many data it still needs, with the state `incomplete` or `error`. */
	missing?: number;
	/**
	 * Pending when it has none; `optional` asks for nothing; `disabled` cannot be
	 * gone to.
	 */
	state?: SectionState;
}

const describe = (
	{ missing = 0, state }: SectionNavItem,
	texts: UiTexts['sectionNav'],
	locale: string,
) => {
	if ((state === 'incomplete' || state === 'error') && missing > 0)
		return counted(texts.missing, missing, locale);

	return state && texts[state];
};

/** The place of a section, or the icon of its state. */
const Marker = ({
	index,
	state,
}: Pick<SectionNavItem, 'state'> & { index: number }) => (
	<span aria-hidden className={styles.marker}>
		{state === 'complete' && <Icon name='check' size='xs' />}
		{state === 'error' && <Icon name='alert-triangle' size='xs' />}
		{state !== 'complete' && state !== 'error' && index + 1}
	</span>
);

/** The state after the label: how much is missing, or its icon where there is no marker. */
const Badge = ({
	isAlone,
	missing = 0,
	state,
}: Pick<SectionNavItem, 'missing' | 'state'> & { isAlone: boolean }) => {
	const { locale } = useLocale();
	const isShort = state === 'incomplete' || state === 'error';

	if (isShort && missing > 0)
		return (
			<span aria-hidden className={styles.badge}>
				{formatNumber(missing, locale)}
			</span>
		);

	if (state === 'incomplete' || (isAlone && state === 'error'))
		return (
			<span aria-hidden className={styles.badge}>
				<Icon name='alert-triangle' size='xs' />
			</span>
		);

	return (
		isAlone &&
		state === 'complete' && (
			<span aria-hidden className={styles.badge}>
				<Icon name='check' size='xs' />
			</span>
		)
	);
};

const Summary = ({
	items,
	texts,
}: {
	items: readonly SectionNavItem[];
	texts: UiTexts['sectionNav'];
}) => {
	const { locale } = useLocale();
	const asked = items.filter(({ state }) => state !== 'optional');
	const complete = asked.filter(({ state }) => state === 'complete').length;

	return (
		asked.length > 0 && (
			<div className={styles.summary}>
				{counted(texts.summary, asked.length, locale).replace(
					'{complete}',
					formatNumber(complete, locale),
				)}
				<span aria-hidden className={styles.track}>
					<span
						className={styles.fill}
						style={
							{
								'--ui-section-nav-share': `${(100 * complete) / asked.length}%`,
							} as CSSProperties
						}
					/>
				</span>
			</div>
		)
	);
};

/**
 * Shortcuts to the sections of a long form or record: a list of links to their
 * ids, the one being read marked as it scrolls (`aria-current='location'`), and
 * the state of each one drawn and said (`complete`, `incomplete`, `error`,
 * `optional`, `disabled`), with how many data are `missing`: a count after the label,
 * or in words under it with `hints`. `summary` adds how many are complete. A link
 * scrolls its section to the top, smoothly unless the person asked for less
 * motion, and gives it the focus; the address does not change.
 *
 * It sticks to the top of what scrolls it (`--ui-section-nav-top` lower, under a bar
 * that sticks there), in a column beside the form. Up to 900 px of screen, or always
 * with `placement='top'`, it is a row of chips across the top that scrolls sideways,
 * the current one kept in sight. Give the sections the `scroll-margin-top` that keeps
 * them clear of what sticks over them (FormSections does). The sections need their `id` on the page when
 * it mounts; without IntersectionObserver only a section gone to is marked.
 *
 * @example
 * ```tsx
 * <SectionNav label='Sections of the report' items={[
 *   { id: 'worker', label: 'Worker', state: 'complete' },
 *   { id: 'accident', label: 'Accident', state: 'error' },
 *   { id: 'documents', label: 'Documents' },
 * ]} />
 * <section id='worker' aria-labelledby='worker-title'>…</section>
 * ```
 *
 * @returns section nav
 */
export const SectionNav = ({
	className,
	hints = false,
	items,
	label,
	labels,
	placement = 'side',
	summary = false,
	...props
}: SectionNavProps) => {
	const texts = { ...useTexts().sectionNav, ...defined(labels) };
	const { locale } = useLocale();
	const list = useRef<HTMLOListElement>(null);
	// one that cannot be gone to is not marked either
	const { current, goTo } = useSectionNav(
		items.filter(({ state }) => state !== 'disabled').map(({ id }) => id),
	);

	// as a row of chips, the current one stays in sight; only the row moves, never the page
	useEffect(() => {
		const row = list.current;
		const link = row?.querySelector<HTMLElement>('[aria-current]');

		if (!row || !link || row.scrollWidth <= row.clientWidth) return;

		row.scrollTo?.({
			left: link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2,
		});
	}, [current]);

	return (
		<nav
			aria-label={label ?? texts.label}
			className={cx(
				styles.root,
				placement === 'top' && styles.top,
				className,
			)}
			{...props}
		>
			{summary && <Summary items={items} texts={texts} />}
			<ol className={styles.list} ref={list}>
				{items.map((item, index) => {
					const said = describe(item, texts, locale);
					const content = (
						<>
							{placement === 'side' && (
								<Marker index={index} state={item.state} />
							)}
							<span className={styles.label}>
								{item.label}
								{said &&
									(hints ? (
										<span className={styles.hint}>
											{said}
										</span>
									) : (
										<VisuallyHidden>
											{' '}
											({said})
										</VisuallyHidden>
									))}
							</span>
							{!hints && (
								<Badge
									isAlone={placement === 'top'}
									missing={item.missing}
									state={item.state}
								/>
							)}
						</>
					);

					return (
						<li key={item.id}>
							{item.state === 'disabled' ? (
								// a link that cannot be followed: no href, said as disabled
								<span
									aria-disabled='true'
									className={styles.link}
									data-state={item.state}
									role='link'
								>
									{content}
								</span>
							) : (
								<a
									aria-current={
										item.id === current
											? 'location'
											: undefined
									}
									className={styles.link}
									data-state={item.state}
									href={`#${item.id}`}
									onClick={(event) => goTo(event, item.id)}
								>
									{content}
								</a>
							)}
						</li>
					);
				})}
			</ol>
		</nav>
	);
};

export interface SectionNavProps extends Omit<
	ComponentProps<'nav'>,
	'children'
> {
	/** The sections, in their order on the page. */
	items: readonly SectionNavItem[];
	/** Says the state of each section in words under its label («3 fields missing»). */
	hints?: boolean;
	/** Names the navigation for assistive technology. */
	label?: string;
	/** The words of each state, of the missing data and of the summary. */
	labels?: Partial<UiTexts['sectionNav']>;
	/** `side`: a column beside the form (a row up to 900 px); `top`: a row over it. */
	placement?: 'side' | 'top';
	/** How many sections are complete, of the ones that are not `optional`. */
	summary?: boolean;
}
