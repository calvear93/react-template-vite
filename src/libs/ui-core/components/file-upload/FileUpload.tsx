import {
	type ChangeEvent,
	type ComponentProps,
	type ReactNode,
	useRef,
	useState,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { defined } from '../../internal/defined.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { Button } from '../button/Button.tsx';
import { Progress } from '../progress/Progress.tsx';
import { useFileUploadField } from './file-upload.hook.ts';
import { formatFileSize, isAccepted } from './file-upload.model.ts';
import { FileUploadBox, fileUploadState } from './FileUploadBox.tsx';
import {
	FileUploadMultiple,
	type FileUploadMultipleProps,
} from './FileUploadMultiple.tsx';
import styles from './FileUpload.module.css';

export { type FileUploadMultipleProps } from './FileUploadMultiple.tsx';

type Problem = keyof UiTexts['fileMessages'];

/** What is wrong with the file, in words: `{accept}` and `{size}` stand for what is taken. */
const messageOf = (
	problem: Problem | undefined,
	texts: UiTexts['fileMessages'],
	{ accept = '', maxSize }: { accept?: string; maxSize?: number },
) =>
	problem &&
	texts[problem]
		.replace('{accept}', accept)
		.replace(
			'{size}',
			maxSize === undefined ? '' : formatFileSize(maxSize),
		);

/** Why a file cannot be taken, if it cannot. */
const problemOf = (
	file: File,
	accept: string | undefined,
	maxSize: number | undefined,
): Problem | undefined => {
	if (!isAccepted(file, accept)) return 'type';

	return maxSize !== undefined && file.size > maxSize ? 'size' : undefined;
};

/** One file asked for: the single FileUpload (see FileUpload). */
const SingleFileUpload = ({
	'aria-invalid': ariaInvalid,
	id,
	accept,
	'aria-describedby': describedBy,
	className,
	disabled,
	error,
	label,
	labels,
	maxSize,
	messages,
	onChange,
	onValueChange,
	progress,
	ref,
	required,
	requirements,
	...props
}: FileUploadProps) => {
	const texts = { ...useTexts().fileUpload, ...defined(labels) };
	const input = useRef<HTMLInputElement>(null);
	const action = useRef<HTMLButtonElement>(null);
	const [file, setFile] = useState<File | null>(null);
	const [problem, setProblem] = useState<Problem>();
	const problems = { ...useTexts().fileMessages, ...defined(messages) };
	const message = error ?? messageOf(problem, problems, { accept, maxSize });
	const field = useFileUploadField({
		'aria-invalid': ariaInvalid,
		id,
		'aria-describedby': describedBy,
		hasLabel: Boolean(label),
		hasMessage: Boolean(message),
		hasRequirements: Boolean(requirements),
		required,
	});

	const take = (next: File | null) => {
		const wrong = next ? problemOf(next, accept, maxSize) : undefined;

		// a file that cannot be taken is shown, with what is wrong, but never sent
		if (input.current && (wrong || next === null)) input.current.value = '';

		setFile(next);
		setProblem(wrong);
		onValueChange?.(wrong ? null : next);
	};

	// a reset form («Clear») leaves the box waiting for its file again
	useFormReset(input, () => {
		setProblem(undefined);

		if (file) take(null);
	});

	const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
		onChange?.(event);
		take(event.target.files?.[0] ?? null);
	};

	/**
	 * Leaves in the input what its user put without its picker (the file dropped, or
	 * none once it is taken away) and says so as the picker does, with a `change`
	 * that bubbles: the form sends what the input holds, and `onChange` and whoever
	 * listens to the form hear of it. The file is taken where a chosen one is.
	 */
	const put = (files: FileList | null) => {
		const target = input.current;

		if (!target) return;

		if (files) target.files = files;
		else target.value = '';

		target.dispatchEvent(new Event('change', { bubbles: true }));
	};

	const handleDrop = (dropped: FileList) => {
		if (dropped.length > 1) {
			setProblem('single');

			return;
		}

		put(dropped);
	};

	return (
		<FileUploadBox
			action={action}
			actionLabel={file ? texts.change : texts.choose}
			className={className}
			describes={field.describes}
			disabled={disabled}
			extraAction={
				file && (
					<Button
						disabled={disabled}
						icon='trash'
						iconOnly
						onClick={() => {
							put(null);
							action.current?.focus();
						}}
						size='sm'
						variant='ghost'
					>
						{texts.remove}
					</Button>
				)
			}
			input={
				<input
					{...props}
					{...field.inputProps}
					accept={accept}
					className={styles.input}
					disabled={disabled}
					id={field.inputId}
					onChange={handleChange}
					onInvalid={(event) => {
						// said in the box, next to its button: the browser's own message
						// would hang from an input nobody sees
						event.preventDefault();
						setProblem('required');
						action.current?.focus();
					}}
					ref={mergeRefs(input, ref)}
					tabIndex={-1}
					type='file'
				/>
			}
			inputId={field.inputId}
			label={label}
			labelId={field.labelId}
			nameId={field.nameId}
			onChoose={() => input.current?.click()}
			onDropFiles={handleDrop}
			required={field.isRequired}
			requirements={requirements}
			requirementsId={field.requirementsId}
			state={fileUploadState(field.isInvalid, Boolean(file))}
		>
			{file && (
				<p className={styles.file}>
					<Icon
						name={message ? 'alert-circle' : 'check-circle'}
						size='sm'
					/>
					<span>{file.name}</span>
				</p>
			)}
			{file && !message && progress !== undefined && (
				<Progress
					className={styles.progress}
					label={texts.uploading}
					value={progress}
				/>
			)}
			{message && (
				<p className={styles.error} id={field.errorId} role='alert'>
					{message}
				</p>
			)}
		</FileUploadBox>
	);
};

/** Whether the props ask for several files. */
const isMultiple = (
	props: FileUploadMultipleProps | FileUploadProps,
): props is FileUploadMultipleProps =>
	'multiple' in props && props.multiple === true;

/**
 * One file asked for: the dashed box says which document (`label`) and what it
 * must be (`requirements`, said before the attempt), its button opens the
 * browser's picker and, once chosen, the box shows the file. Dropping a file on
 * the box is a shortcut; the button does it all.
 *
 * The real `<input type='file'>` stays in the form, hidden: `name` sends the
 * file, and `required`, `accept` and `maxSize` (bytes) are checked here (a file
 * that is not accepted or weighs more is shown with what is wrong, and not
 * sent). `onValueChange` gets the file, or null. It is not controlled (no
 * `value` / `defaultValue`): as any file input, what it holds is its user's;
 * a reset of its form empties it. What only the server can tell (unreadable, a
 * virus) comes back in `error`. `className` goes to the box; every other prop and
 * the `ref`, to the input: its `onChange`, and the `change` its form hears, tell
 * of a file chosen, dropped or taken away alike.
 *
 * The kit uploads nothing: the file goes with its form. An app that uploads it
 * as it is chosen says how far it is with `progress` (0 to 100), drawn as a
 * Progress under the name of the file and left out once it is done.
 *
 * With `multiple` it asks for several: each file chosen or dropped joins a list where
 * it can be taken away, `maxFiles` and `maxSize` (bytes, each file) limit them, a file
 * refused says why, and `onValueChange` gets the list; the input sends them all.
 * `getProgress(file)` says how far the upload of each one is.
 *
 * Inside a Field it takes its label (leave `label` out), hint, error and
 * `required` from it; the hidden input is the control: invalid, required and
 * described for assistive technology, as its button is.
 *
 * @example
 * ```tsx
 * <FileUpload
 *   name='license'
 *   label='Medical certificate'
 *   requirements='PDF or image, up to 5 MB'
 *   accept='.pdf,image/*'
 *   maxSize={5 * 1024 * 1024}
 *   progress={uploaded}
 *   required
 * />
 * <FileUpload multiple name='exams' label='Exams' maxFiles={5} maxSize={5 * 1024 * 1024} />
 * ```
 *
 * @returns file upload
 */
export const FileUpload = (props: FileUploadMultipleProps | FileUploadProps) =>
	isMultiple(props) ? (
		<FileUploadMultiple {...props} />
	) : (
		<SingleFileUpload {...props} />
	);

export interface FileUploadProps extends Omit<
	ComponentProps<'input'>,
	'children' | 'defaultValue' | 'multiple' | 'type' | 'value'
> {
	/** The files that can be taken, as the `accept` of a file input (`.pdf,image/*`). */
	accept?: string;
	/** What is wrong with the file, when only the server can tell. */
	error?: ReactNode;
	/** The document asked for («Medical certificate»). Inside a Field, leave it out: the Field names the box. */
	label?: ReactNode;
	labels?: Partial<UiTexts['fileUpload']>;
	/** How heavy the file may be, in bytes. */
	maxSize?: number;
	/** The texts of a missing or refused file; `{accept}` and `{size}` stand for what is taken. */
	messages?: Partial<UiTexts['fileMessages']>;
	/** One file: left out or false. It tells the two kinds of props apart, so `onValueChange` knows what it gets. */
	multiple?: false;
	/** How far the app's upload of the file is, from 0 to 100. Without it, no bar. */
	progress?: number;
	/** What the file must be, said before the attempt (format, size). */
	requirements?: ReactNode;
	/** The file chosen, or null when there is none or it cannot be taken. */
	onValueChange?: (file: File | null) => void;
}
