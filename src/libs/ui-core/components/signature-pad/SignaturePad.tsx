import { type ComponentProps, type CSSProperties, use, useId } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { FieldContext } from '../../internal/field/field.context.ts';
import {
	type FieldControlProps,
	useFieldControl,
} from '../../internal/field/use-field-control.hook.ts';
import { HiddenInput } from '../../internal/hidden-input/HiddenInput.tsx';
import { Button } from '../button/Button.tsx';
import { Input } from '../input/Input.tsx';
import { SegmentedControl } from '../segmented-control/SegmentedControl.tsx';
import { type SignatureMode, useSignaturePad } from './signature-pad.hook.ts';
import styles from './SignaturePad.module.css';

/**
 * What a SignaturePad is told as a control, by its own props or by the Field around
 * it. The group is named by the label of the Field (no `for` can point to a group)
 * and described by its hint and its error; `aria-invalid` and `aria-required` go
 * on the box of a typed signature, the one part whose role takes them.
 *
 * @param props - what the pad was told itself, and its name outside a Field
 *
 * @returns the attributes of the group and of the box of a typed signature
 */
const useSignatureField = ({
	fallbackName,
	...props
}: FieldControlProps & { fallbackName: string }) => {
	const labelId = use(FieldContext)?.labelId;
	const control = useFieldControl(props);
	const isInvalid =
		control['aria-invalid'] === true || control['aria-invalid'] === 'true';

	return {
		group: {
			...(labelId
				? { 'aria-labelledby': labelId }
				: { 'aria-label': fallbackName }),
			'data-invalid': isInvalid || undefined,
			'aria-describedby': control['aria-describedby'],
		},
		typed: {
			'aria-invalid': control['aria-invalid'],
			'aria-describedby': control['aria-describedby'],
			'aria-required': control.required || undefined,
		},
	};
};

/**
 * A signature drawn with a pen, a finger or a mouse (Pointer Events: smooth lines
 * of one width, the pressure not read), or typed: «Type» takes the name with
 * the keyboard and draws it as the signature, so it is never only for a pointer.
 * «Undo» takes the last stroke back, «Clear» all of them.
 *
 * Each change sends `onValueChange` the signature as a PNG data URL (dark ink on a
 * transparent ground, whatever the theme of the screen), or `null` when there is
 * none; with `name` the form gets that data URL. The canvas is drawn at the pixel
 * ratio of the screen, and a pad that changes size keeps its drawing, scaled to
 * fit. It is not controlled (no `value`): what it holds is its strokes, which no
 * image gives back.
 *
 * Inside a `Field` it takes its label, hint, error and `required` from it: the
 * group is named by the label and described by the hint and the error
 * (`data-invalid` for its look); the box of a typed signature says it is invalid
 * and required, which the role of a group cannot. `required` is said, never
 * enforced: the form checks that there is a signature and says so with `error`.
 *
 * @example
 * ```tsx
 * <Field label='Signature of the worker' error={errors.signature} required>
 *   <SignaturePad name='signature' onValueChange={setSignature} />
 * </Field>
 * ```
 *
 * @returns signature pad
 */
export const SignaturePad = ({
	'aria-invalid': ariaInvalid,
	'aria-describedby': describedBy,
	className,
	disabled = false,
	height = 180,
	inkWidth = 2.5,
	labels,
	name,
	onValueChange,
	required,
	style,
	...props
}: SignaturePadProps) => {
	const id = useId();
	const texts = { ...useTexts().signaturePad, ...defined(labels) };
	const field = useSignatureField({
		'aria-invalid': ariaInvalid,
		'aria-describedby': describedBy,
		fallbackName: texts.signature,
		required,
	});
	const {
		canvas,
		clear,
		handlers,
		isEmpty,
		mode,
		setMode,
		setTyped,
		strokes,
		typed,
		undo,
		value,
	} = useSignaturePad({ disabled, inkWidth, onValueChange });

	return (
		<div
			{...field.group}
			className={cx(styles.root, className)}
			data-empty={isEmpty || undefined}
			data-mode={mode}
			role='group'
			style={
				{
					...style,
					'--ui-signature-height': `${height}px`,
				} as CSSProperties
			}
			{...props}
		>
			{/* the controls inside are the pad's own: the Field names the whole */}
			<FieldContext value={null}>
				<SegmentedControl<SignatureMode>
					className={styles.modes}
					disabled={disabled}
					legend={texts.mode}
					onValueChange={setMode}
					options={[
						{ icon: 'edit', label: texts.draw, value: 'draw' },
						{ icon: 'document', label: texts.type, value: 'type' },
					]}
					size='sm'
					value={mode}
				/>

				{mode === 'type' && (
					<Input
						{...field.typed}
						aria-label={texts.typed}
						autoComplete='name'
						disabled={disabled}
						onChange={(event) => setTyped(event.target.value)}
						placeholder={texts.typed}
						value={typed}
					/>
				)}

				<div className={styles.pad}>
					<canvas
						aria-describedby={`${id}-hint`}
						aria-label={isEmpty ? texts.empty : texts.signed}
						className={styles.canvas}
						ref={canvas}
						role='img'
						{...handlers}
					/>
				</div>

				<div className={styles.footer}>
					<span className={styles.hint} id={`${id}-hint`}>
						{mode === 'draw' && texts.hint}
					</span>
					<div className={styles.actions}>
						{mode === 'draw' && (
							<Button
								disabled={disabled || strokes === 0}
								icon='history'
								onClick={undo}
								size='sm'
								variant='ghost'
							>
								{texts.undo}
							</Button>
						)}
						<Button
							disabled={disabled || isEmpty}
							icon='eraser'
							onClick={clear}
							size='sm'
							variant='ghost'
						>
							{texts.clear}
						</Button>
					</div>
				</div>
			</FieldContext>

			{name && (
				<HiddenInput disabled={disabled} name={name} value={value} />
			)}
		</div>
	);
};

export interface SignaturePadProps extends Omit<
	ComponentProps<'div'>,
	'children' | 'onChange'
> {
	/** No drawing, typing nor clearing. */
	disabled?: boolean;
	/** The height of the pad, in pixels (it takes the width of its container). */
	height?: number;
	/** The width of a stroke, in pixels. */
	inkWidth?: number;
	labels?: Partial<UiTexts['signaturePad']>;
	/** The name the PNG data URL is sent with ('' while there is no signature). */
	name?: string;
	/** A signature is asked for: said to assistive technology, checked by the form. */
	required?: boolean;
	/** Hears each change: the PNG data URL of the signature, or `null` without one. */
	onValueChange?: (dataUrl: string | null) => void;
}
