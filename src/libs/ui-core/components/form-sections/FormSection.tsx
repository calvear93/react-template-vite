import { type ReactNode, use, useLayoutEffect } from 'react';
import { cx } from '../../internal/cx.ts';
import { Card } from '../card/Card.tsx';
import { type SectionNavItem } from '../section-nav/SectionNav.tsx';
import {
	FormSectionsContext,
	type FormSectionVariant,
} from './form-sections.context.ts';
import styles from './FormSections.module.css';

/**
 * A part of a form with its title: a Card, or with `variant='box'` a fieldset with
 * the title on its line, for a form that is whole in one Card. It goes alone or in a FormSections, which lists it in its
 * index; one without a `title` is listed only if it has an `aria-label`.
 *
 * @example
 * ```tsx
 * <FormSection id='worker' title='Worker' description='As in the contract'>
 *   <Field label='RUT' required><InputRut name='rut' /></Field>
 * </FormSection>
 * ```
 *
 * @returns section of a form
 */
export const FormSection = ({
	id,
	'aria-label': ariaLabel,
	children,
	className,
	description,
	headingLevel,
	missing,
	state,
	title,
	variant,
}: FormSectionProps) => {
	const group = use(FormSectionsContext);
	const register = group?.register;
	const name = title ?? ariaLabel;

	useLayoutEffect(() => {
		if (!register || !name) return;

		return register({ id, label: name, missing, state });
	}, [id, missing, name, register, state]);

	if ((variant ?? group?.variant) === 'box')
		return (
			<fieldset
				aria-label={title ? undefined : ariaLabel}
				className={cx(styles.section, styles.box, className)}
				id={id}
			>
				{title && <legend className={styles.legend}>{title}</legend>}
				{description && (
					<p className={styles.description}>{description}</p>
				)}
				{children}
			</fieldset>
		);

	return (
		<Card
			aria-label={title ? undefined : ariaLabel}
			className={cx(styles.section, className)}
			description={description}
			headingLevel={headingLevel}
			id={id}
			title={title}
		>
			{children}
		</Card>
	);
};

export interface FormSectionProps {
	/** What the index goes to: unique on the page. */
	id: string;
	/** The fields. */
	children: ReactNode;
	/** Names a section without a visible title. */
	'aria-label'?: string;
	className?: string;
	description?: ReactNode;
	/** The level of the title of a card. */
	headingLevel?: 2 | 3 | 4 | 5 | 6;
	/** How many data it still needs, when the page knows better than its controls. */
	missing?: SectionNavItem['missing'];
	/** How it is, when the page knows better than its controls. */
	state?: SectionNavItem['state'];
	title?: ReactNode;
	/** Default: that of the FormSections around it, else `card`. */
	variant?: FormSectionVariant;
}
