import { type ComponentProps, type CSSProperties, use, useId } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { FieldContext } from '../../internal/field/field.context.ts';
import { HiddenInput } from '../../internal/hidden-input/HiddenInput.tsx';
import { Button } from '../button/Button.tsx';
import { Input } from '../input/Input.tsx';
import { SegmentedControl } from '../segmented-control/SegmentedControl.tsx';
import { type SignatureMode, useSignaturePad } from './signature-pad.hook.ts';
import styles from './SignaturePad.module.css';

/**
 * A signature drawn with a pen, a finger or a mouse (Pointer Events: smooth lines
 * of one width, the pressure not read), or typed: «Type» takes the name with
 * the keyboard and draws it as the signature, so it is never only for a pointer.
 * «Undo» takes the last stroke back, «Clear» all of them.
 *
 * Each change sends `onChange` the signature as a PNG data URL (dark ink on a
 * transparent ground, whatever the theme of the screen), or `null` when there is
 * none; with `name` the form gets that data URL. The canvas is drawn at the pixel
 * ratio of the screen, and a pad that changes size keeps its drawing, scaled to
 * fit. Inside a `Field` it takes its label, hint, error and `required` from it.
 *
 * @example
 * ```tsx
 * <Field label='Signature of the worker' error={errors.signature} required>
 *   <SignaturePad name='signature' onChange={setSignature} />
 * </Field>
 * ```
 *
 * @returns signature pad
 */
export const SignaturePad = ({
	className,
	disabled = false,
	height = 180,
	inkWidth = 2.5,
	labels,
	name,
	onChange,
	style,
	...props
}: SignaturePadProps) => {
	const id = useId();
	const field = use(FieldContext);
	const texts = { ...useTexts().signaturePad, ...defined(labels) };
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
	} = useSignaturePad({ disabled, inkWidth, onChange });
	// inside a Field, its label names the pad and its hint and error describe it
	const naming = field
		? {
				'data-invalid': field.invalid || undefined,
				'aria-describedby': field.describedBy,
				'aria-labelledby': field.labelId,
			}
		: { 'aria-label': texts.signature };

	return (
		<div
			{...naming}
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
	/** Hears each change: the PNG data URL of the signature, or `null` without one. */
	onChange?: (dataUrl: string | null) => void;
}
