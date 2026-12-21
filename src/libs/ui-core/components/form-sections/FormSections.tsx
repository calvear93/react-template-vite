import { type ReactNode, useRef } from 'react';
import { cx } from '../../internal/cx.ts';
import {
	SectionNav,
	type SectionNavItem,
	type SectionNavProps,
} from '../section-nav/SectionNav.tsx';
import {
	FormSectionsContext,
	type FormSectionVariant,
} from './form-sections.context.ts';
import { useNavSize, useRegisteredSections } from './form-sections.hook.ts';
import { useSectionStatus } from './section-status.hook.ts';
import styles from './FormSections.module.css';

/** The index with how each section is, read from its controls. */
const StatusNav = ({
	items,
	...props
}: Omit<SectionNavProps, 'hints' | 'summary'>) => {
	const status = useSectionStatus(items.map(({ id }) => id));
	const isColumn = props.placement === 'side';
	const known: SectionNavItem[] = items.map((item) =>
		item.state === undefined ? { ...item, ...status[item.id] } : item,
	);

	return (
		<SectionNav
			{...props}
			hints={isColumn}
			items={known}
			summary={isColumn}
		/>
	);
};

/**
 * A long form in sections, one under the other: FormSection, and any field or card
 * that belongs to none. It goes inside the `<form>`. Everything else is opted in:
 *
 * - `showNav`: an index of the sections (SectionNav) that follows the reading and goes
 *   to each one: a column at the left, or with `navPlacement='top'` a row over them.
 *   Up to 900 px of screen the column is a row too.
 * - `showStatus`: the index says how each section is, from the validity of its
 *   controls (`useSectionStatus`): how many data are missing, complete, or optional
 *   when it asks for nothing; what is missing is an error once the person tried to
 *   send. The `state` and `missing` given to a section win.
 *
 * The sections are cards of their own on the page (`variant='card'`), or boxes with
 * the title on their line (`'box'`), which have no surface: put the whole form, with
 * its index, in one Card. Do not put boxes on the page, nor mix them with cards.
 *
 * The index sticks to the top of what scrolls it, and a section gone to lands under
 * it; with a bar of the page stuck there, say how tall it is in
 * `--ui-section-nav-top`.
 *
 * @example
 * ```tsx
 * <form onSubmit={handleSubmit}>
 *   <FormSections showNav showStatus navLabel='Sections of the report'>
 *     <FormSection id='worker' title='Worker'>…</FormSection>
 *     <FormSection id='accident' title='Accident'>…</FormSection>
 *   </FormSections>
 * </form>
 *
 * <Card title='Report'>
 *   <form><FormSections variant='box'>…</FormSections></form>
 * </Card>
 * ```
 *
 * @returns sections of a form
 */
export const FormSections = ({
	children,
	className,
	navLabel,
	navLabels,
	navPlacement = 'side',
	showNav = false,
	showStatus = false,
	variant = 'card',
}: FormSectionsProps) => {
	const root = useRef<HTMLDivElement>(null);
	const { register, sections } = useRegisteredSections();
	const hasNav = showNav && sections.length > 0;
	const Nav = showStatus ? StatusNav : SectionNav;

	useNavSize(root, hasNav);

	return (
		<FormSectionsContext value={{ register, variant }}>
			<div
				className={cx(
					styles.root,
					hasNav && styles[navPlacement],
					variant === 'box' && styles.boxes,
					className,
				)}
				ref={root}
			>
				{hasNav && (
					<Nav
						items={sections}
						label={navLabel}
						labels={navLabels}
						placement={navPlacement}
					/>
				)}
				<div className={styles.sections}>{children}</div>
			</div>
		</FormSectionsContext>
	);
};

export interface FormSectionsProps {
	/** The sections, and what belongs to none. */
	children: ReactNode;
	className?: string;
	/** Names the index for assistive technology. */
	navLabel?: SectionNavProps['label'];
	/** The words of the index (`sectionNav`). */
	navLabels?: SectionNavProps['labels'];
	/** Where the index goes: a column at the left, or a row over the sections. */
	navPlacement?: SectionNavProps['placement'];
	/** Shows the index of the sections. */
	showNav?: boolean;
	/** The index says how each section is. */
	showStatus?: boolean;
	/** How the sections are drawn: a `card` each, or a `box` each inside one Card with the whole form. */
	variant?: FormSectionVariant;
}
