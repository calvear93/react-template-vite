import { type AriaAttributes, use, useId } from 'react';
import { cx } from '../../internal/cx.ts';
import { FieldContext } from '../../internal/field/field.context.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';

/**
 * The ids of the parts of a file upload: the label that names the box, the
 * requirements and the error its button is described by. They come from an id of
 * the upload's own, never from the one of its input: inside a Field that one is
 * the Field's, whose label and error have ids of the same shape.
 *
 * @param baseId - an id of the upload
 *
 * @returns the id of each part
 */
export const fileUploadIds = (baseId: string) => ({
	errorId: `${baseId}-error`,
	labelId: `${baseId}-label`,
	requirementsId: `${baseId}-requirements`,
});

/**
 * What a file upload is told as a control: by its own props, or by the Field
 * around it (the id its label points to, the hint and the error that describe
 * it, whether it is invalid or required). The hidden input carries it all, as the
 * control of the form; the box takes its name from its own label, or from the
 * Field's when it has none.
 *
 * @param options - the props of the control, and whether the box shows a message or requirements
 *
 * @returns the ids, what names and describes the box, and the props of the input
 */
export const useFileUploadField = ({
	'aria-invalid': ariaInvalid,
	id,
	'aria-describedby': describedBy,
	hasLabel,
	hasMessage,
	hasRequirements,
	required,
}: {
	'aria-invalid': AriaAttributes['aria-invalid'];
	id: string | undefined;
	'aria-describedby': string | undefined;
	/** The box has a label of its own. */
	hasLabel: boolean;
	/** The box says something is wrong. */
	hasMessage: boolean;
	hasRequirements: boolean;
	required: boolean | undefined;
}) => {
	const baseId = useId();
	const fieldLabelId = use(FieldContext)?.labelId;
	const control = useFieldControl({
		'aria-invalid': ariaInvalid,
		id,
		'aria-describedby': describedBy,
		required,
	});
	const ids = fileUploadIds(baseId);
	const isToldInvalid =
		control['aria-invalid'] === true || control['aria-invalid'] === 'true';
	const isRequired = Boolean(control.required);
	const describes = cx(
		hasRequirements && ids.requirementsId,
		hasMessage && ids.errorId,
		control['aria-describedby'],
	);

	return {
		...ids,
		inputId: control.id ?? baseId,
		/** Something is wrong: said by the box, or by its Field. */
		isInvalid: hasMessage || isToldInvalid,
		/** The id of what names the box: its label, or the one of its Field. */
		nameId: hasLabel ? ids.labelId : fieldLabelId,
		/** What its button is described by, after the name of the box. */
		describes,
		isRequired,
		/** What the hidden input says of itself to assistive technology and to its form. */
		inputProps: {
			'aria-invalid': hasMessage ? true : control['aria-invalid'],
			'aria-describedby': describes,
			required: isRequired,
		},
	};
};
