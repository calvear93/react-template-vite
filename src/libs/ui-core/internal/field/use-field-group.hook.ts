import { type AriaAttributes, type ReactNode, use, useId } from 'react';
import { cx } from '../cx.ts';
import { FieldContext, type FieldContextValue } from './field.context.ts';

/** What every group of choices takes to name, describe and mark itself. */
export interface FieldGroupProps {
	/** What is wrong and how to fix it. Marks the group as invalid. */
	error?: ReactNode;
	/** What the choice expects, said before the attempt. */
	hint?: ReactNode;
	/** What is being chosen: the name of the group. Inside a Field, its label names it. */
	legend?: ReactNode;
	/** A choice must be made. */
	required?: boolean;
}

/** What a group may be told from outside besides its own props. */
export interface UseFieldGroupOptions extends FieldGroupProps {
	'aria-invalid'?: AriaAttributes['aria-invalid'];
	id?: string;
	'aria-describedby'?: string;
	'aria-label'?: string;
	'aria-labelledby'?: string;
}

/** Outside a Field there is nothing to take. */
const NO_FIELD: Partial<FieldContextValue> = {};

const isGiven = (node: ReactNode) =>
	node !== undefined && node !== null && node !== false && node !== '';

const isTold = (invalid: AriaAttributes['aria-invalid']) =>
	invalid !== undefined && invalid !== false && invalid !== 'false';

/**
 * What a group of controls (radios, the boxes of a code, the two thumbs of a range)
 * says of itself: its name, its description, whether it is invalid or required. A
 * group has no single control a label can point to, so it names itself with its
 * `legend` and describes itself with its `hint` and `error`; inside a Field, what it
 * was not given comes from the Field: its label names the group, its hint and error
 * describe it, its `required` and its error mark it. What the group was given wins.
 *
 * @example
 * ```tsx
 * const group = useFieldGroup({ error, hint, legend, required });
 *
 * <fieldset {...group.fieldset} role='radiogroup'>
 *   {group.hasLegend && <legend id={group.legendId}>{legend}</legend>}
 * ```
 *
 * @param options - what the group was given: its texts, and the ARIA props of its caller
 *
 * @returns the ids and the state to put on the group and on its texts
 */
export const useFieldGroup = ({
	'aria-invalid': ariaInvalid,
	id,
	'aria-describedby': describedBy,
	'aria-label': ariaLabel,
	'aria-labelledby': labelledBy,
	error,
	hint,
	legend,
	required,
}: UseFieldGroupOptions) => {
	const ownId = useId();
	const field = use(FieldContext) ?? NO_FIELD;
	const hasLegend = isGiven(legend);
	const hasHint = isGiven(hint);
	const hasError = isGiven(error);
	const legendId = `${ownId}-legend`;
	const hintId = `${ownId}-hint`;
	const errorId = `${ownId}-error`;
	// a name in words given by the caller is the name: no id beside it
	const fieldName = ariaLabel ? undefined : field.labelId;

	const invalid = hasError || isTold(ariaInvalid ?? field.invalid);
	const isRequired = required ?? field.required ?? false;
	/** The id of what names the group: its caller's, its legend, the label of its Field. */
	const name = labelledBy ?? (hasLegend ? legendId : fieldName);

	return {
		errorId,
		hintId,
		invalid,
		legendId,
		hasHint,
		hasLegend,
		labelledBy: name,
		required: isRequired,
		/** What the element of the group says of it: spread it on a `fieldset role='radiogroup'`. */
		fieldset: {
			'aria-invalid': invalid || undefined,
			// the id of the Field's control: what its label and a link to the field point to
			id: id ?? field.id,
			'aria-labelledby': name,
			'aria-required': isRequired || undefined,
			'aria-describedby': cx(
				describedBy,
				hasHint && hintId,
				hasError && errorId,
				field.describedBy,
			),
		},
	};
};
