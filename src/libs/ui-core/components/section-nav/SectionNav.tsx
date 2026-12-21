import { type ComponentProps, type ReactNode, useEffect, useRef } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { VisuallyHidden } from '../visually-hidden/VisuallyHidden.tsx';
import { useSectionNav } from './section-nav.hook.ts';
import styles from './SectionNav.module.css';

/** One section of the page the nav goes to. */
export interface SectionNavItem {
	/** The `id` of the section on the page. */
	id: string;
	label: ReactNode;
	/** Pending when it has none; `disabled` cannot be gone to. */
	state?: 'complete' | 'disabled' | 'error';
}

const Marker = ({
	index,
	state,
}: {
	index: number;
	state: SectionNavItem['state'];
}) => (
	<span aria-hidden className={styles.marker}>
		{state === 'complete' && <Icon name='check' size='xs' />}
		{state === 'error' && <Icon name='alert-triangle' size='xs' />}
		{state !== 'complete' && state !== 'error' && index + 1}
	</span>
);

/**
 * Shortcuts to the sections of a long form or record: a list of links to their
 * ids, the one being read marked as it scrolls (`aria-current='location'`), and
 * the state of each one drawn and said (`complete`, `error`, `disabled`). A link
 * scrolls its section to the top, smoothly unless the person asked for less
 * motion, and gives it the focus; the address does not change.
 *
 * It sticks to the top of what scrolls it, in a column beside the form. Up to
 * 900 px of screen it is a row of chips across the top that scrolls sideways,
 * the current one kept in sight. The sections need their `id` on the page when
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
	items,
	label,
	labels,
	...props
}: SectionNavProps) => {
	const texts = { ...useTexts().sectionNav, ...defined(labels) };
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
			className={cx(styles.root, className)}
			{...props}
		>
			<ol className={styles.list} ref={list}>
				{items.map((item, index) => {
					const content = (
						<>
							<Marker index={index} state={item.state} />
							<span className={styles.label}>
								{item.label}
								{item.state && (
									<VisuallyHidden>
										{' '}
										({texts[item.state]})
									</VisuallyHidden>
								)}
							</span>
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
	/** Names the navigation for assistive technology. */
	label?: string;
	/** The words of each state, for assistive technology. */
	labels?: Partial<UiTexts['sectionNav']>;
}
