import { type ComponentProps, type ReactNode, useRef } from 'react';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { useStuckToBottom } from './action-bar.hook.ts';
import styles from './ActionBar.module.css';

/**
 * The actions of a page or a form, in one bar at its end: the main ones at the
 * end (`children`, the `solid` one last), the secondary ones at the start
 * (`secondary`: «Cancel», «Back»), and between them a short `status` that is
 * announced politely when it changes («Unsaved changes», «Saved at 10:42»).
 *
 * `sticky` (the default) keeps it at the bottom of what scrolls (the content of
 * an AppShell, a Page, a panel) while the form goes on under it; only then it
 * casts a shadow (`data-stuck`), so at its place, after the last field, it lies
 * flat. Narrower than 480 px of its own width it stacks: the status, the main
 * actions, then the secondary ones, each across the bar.
 *
 * @example
 * ```tsx
 * <ActionBar status='Unsaved changes'
 *   secondary={<Button variant='ghost' href='/claims'>Cancel</Button>}>
 *   <Button variant='outlined'>Save draft</Button>
 *   <Button type='submit'>Send the report</Button>
 * </ActionBar>
 * ```
 *
 * @returns action bar
 */
export const ActionBar = ({
	children,
	className,
	label,
	ref,
	secondary,
	status,
	sticky = true,
	...props
}: ActionBarProps) => {
	const texts = useTexts().actionBar;
	const bar = useRef<HTMLDivElement>(null);
	const isStuck = useStuckToBottom(bar, sticky);

	return (
		<div
			aria-label={label ?? texts.label}
			className={cx(styles.root, className)}
			data-sticky={sticky || undefined}
			data-stuck={isStuck || undefined}
			ref={mergeRefs(bar, ref)}
			role='group'
			{...props}
		>
			<div className={styles.inner}>
				{secondary && (
					<div className={styles.secondary}>{secondary}</div>
				)}
				<p className={styles.status} role='status'>
					{status}
				</p>
				{children && <div className={styles.primary}>{children}</div>}
			</div>
		</div>
	);
};

export interface ActionBarProps extends ComponentProps<'div'> {
	/** The main actions, at the end; the `solid` one last. */
	children?: ReactNode;
	/** Names the group of actions for assistive technology. */
	label?: string;
	/** The secondary actions, at the start («Cancel», «Back»). */
	secondary?: ReactNode;
	/** A short state of the work, between them; announced politely when it changes. */
	status?: ReactNode;
	/** Stays at the bottom of what scrolls while there is content under it. */
	sticky?: boolean;
}
