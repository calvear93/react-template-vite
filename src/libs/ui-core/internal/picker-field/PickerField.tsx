import {
	type ChangeEvent,
	type ComponentProps,
	type FocusEvent,
	type KeyboardEvent,
	type ReactNode,
	type Ref,
	type RefObject,
	useId,
	useRef,
} from 'react';
import { Button } from '../../components/button/Button.tsx';
import { VisuallyHidden } from '../../components/visually-hidden/VisuallyHidden.tsx';
import { type IconName } from '../../icon/icon.registry.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../cx.ts';
import { FieldContext } from '../field/field.context.ts';
import { type FieldControlProps } from '../field/use-field-control.hook.ts';
import { HiddenInput } from '../hidden-input/HiddenInput.tsx';
import { mergeRefs } from '../merge-refs.ts';
import { Popup } from '../popup/Popup.tsx';
import control from '../control/control.module.css';
import styles from './PickerField.module.css';

/**
 * What DatePicker and TimePicker draw alike: a text input with a button at its
 * end that opens a panel, the format of the input for assistive technology, the
 * hidden input the value is sent with, the place of the message of a wrong value,
 * and the panel: a dialog that is not modal, with what the picker puts in it
 * (`children`) over a foot of two buttons: a shortcut («Hoy», «Ahora»), when it
 * has one, and «Limpiar».
 *
 * It only draws and wires: its state and handlers are `picker`, what
 * `useMaskedPickerField` gives to the hook of each picker.
 *
 * @example
 * ```tsx
 * <PickerField field={field} icon='calendar' input={input} labels={texts} message={date.message}
 *   picker={date} placeholder='dd-mm-aaaa' root={root} shortcut={{ label: 'Hoy', value: today }}>
 *   <Calendar value={date.value} onValueChange={date.pick} />
 * </PickerField>
 * ```
 *
 * @returns the field of a picker, with its panel
 */
export const PickerField = ({
	children,
	className,
	disabled,
	field,
	footerClassName,
	icon,
	input,
	inputClassName,
	labels,
	message,
	name,
	picker,
	placeholder,
	popupClassName,
	ref,
	root,
	shortcut,
	size,
}: PickerFieldProps) => {
	const formatId = useId();
	const messageId = useId();
	const dialogId = useId();
	const anchor = useRef<HTMLSpanElement>(null);

	return (
		<div
			className={cx(styles.root, className)}
			onBlur={picker.handleBlur}
			ref={root}
		>
			<span className={styles.field} ref={anchor}>
				<input
					autoComplete='off'
					inputMode='numeric'
					placeholder={placeholder}
					type='text'
					{...field}
					aria-describedby={cx(
						formatId,
						field['aria-describedby'],
						message && messageId,
					)}
					aria-invalid={message ? true : field['aria-invalid']}
					className={cx(
						control.control,
						control[size],
						styles.input,
						inputClassName,
					)}
					disabled={disabled}
					onChange={picker.handleChange}
					onKeyDown={picker.handleKeyDown}
					ref={mergeRefs(input, ref)}
					value={picker.text}
				/>
				<button
					aria-controls={picker.isOpen ? dialogId : undefined}
					aria-expanded={picker.isOpen}
					aria-haspopup='dialog'
					aria-label={labels.open}
					className={styles.opener}
					disabled={disabled}
					onClick={picker.toggle}
					type='button'
				>
					<Icon name={icon} size='sm' />
				</button>
			</span>

			<VisuallyHidden id={formatId}>{labels.format}</VisuallyHidden>
			{name && (
				<HiddenInput
					disabled={disabled}
					form={field.form}
					name={name}
					value={picker.value}
				/>
			)}
			<span aria-live='polite' className={control.error} id={messageId}>
				{message}
			</span>

			<Popup
				anchor={anchor}
				aria-label={labels.dialog}
				aria-modal={false}
				className={popupClassName}
				id={dialogId}
				onKeyDown={picker.closeOnEscape}
				open={picker.isOpen}
				role='dialog'
				tabIndex={-1}
			>
				{/* the Field names the input above: the selects of a calendar are not its control */}
				<FieldContext value={null}>{children}</FieldContext>

				<div className={cx(styles.footer, footerClassName)}>
					{shortcut && (
						<Button
							disabled={shortcut.disabled}
							onClick={() => picker.pick(shortcut.value)}
							size='sm'
							variant='ghost'
						>
							{shortcut.label}
						</Button>
					)}
					<Button
						onClick={() => picker.pick('')}
						size='sm'
						variant='ghost'
					>
						{labels.clear}
					</Button>
				</div>
			</Popup>
		</div>
	);
};

export interface PickerFieldProps {
	/** What the panel offers to pick from: a calendar, the lists or the face of a clock. */
	children: ReactNode;
	/**
	 * The props of the text input, as `useFieldControl` left them: whatever the
	 * picker was given and does not keep for itself.
	 */
	field: FieldControlProps & Omit<ComponentProps<'input'>, 'ref'>;
	/** The icon of the button that opens the panel. */
	icon: IconName;
	/** The text input: the ref the hook of the picker reads. */
	input: RefObject<HTMLInputElement | null>;
	/** The texts: «Limpiar», the name of the panel, the format said in words, the name of the button. */
	labels: { clear: string; dialog: string; format: string; open: string };
	/** What is wrong with the value, said under the field. */
	message: string | undefined;
	/** How the value is typed: `dd-mm-aaaa`. A `placeholder` in `field` takes its place. */
	placeholder: string;
	/** The wrapper: the ref the hook of the picker reads. */
	root: RefObject<HTMLDivElement | null>;
	size: 'lg' | 'md' | 'sm';
	/** The state of the field and of its panel, and their handlers. */
	picker: {
		isOpen: boolean;
		/** What the input shows. */
		text: string;
		/** What the form gets. */
		value: string;
		closeOnEscape: (event: KeyboardEvent) => void;
		handleBlur: (event: FocusEvent) => void;
		handleChange: (event: ChangeEvent<HTMLInputElement>) => void;
		handleKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
		/** Takes a value of the foot: the one of the shortcut, or '' for none. */
		pick: (value: string) => void;
		toggle: () => void;
	};
	/** Goes to the wrapper, after its own class. */
	className?: string;
	disabled?: boolean;
	footerClassName?: string;
	inputClassName?: string;
	/** The name the value is sent with. */
	name?: string;
	popupClassName?: string;
	/** The ref the picker was given: the text input gets it. */
	ref?: Ref<HTMLInputElement>;
	/** The first button of the foot, which picks a value at once: today, now. None: «Limpiar» alone. */
	shortcut?: { disabled: boolean; label: string; value: string };
}
