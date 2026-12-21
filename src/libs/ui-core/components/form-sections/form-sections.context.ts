import { createContext } from 'react';
import { type SectionNavItem } from '../section-nav/SectionNav.tsx';

/** How a section of a form is drawn: a card, or a box with the title on its line. */
export type FormSectionVariant = 'box' | 'card';

/** What a FormSection takes from the FormSections around it. */
export interface FormSectionsContextValue {
	variant: FormSectionVariant;
	/** Adds the section to the index; returns how to take it out. */
	register: (section: SectionNavItem) => () => void;
}

/** The FormSections around a FormSection; none when it goes alone. */
export const FormSectionsContext = createContext<
	FormSectionsContextValue | undefined
>(undefined);
