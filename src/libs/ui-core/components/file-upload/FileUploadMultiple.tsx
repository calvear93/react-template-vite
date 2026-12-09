import {
	type ChangeEvent,
	type ComponentProps,
	type ReactNode,
	useRef,
	useState,
} from 'react';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { defined } from '../../internal/defined.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { plural } from '../../internal/plural.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { Button } from '../button/Button.tsx';
import { Progress } from '../progress/Progress.tsx';
import { useFileUploadField } from './file-upload.hook.ts';
import { formatFileSize, isAccepted, isSameFile } from './file-upload.model.ts';
import { FileUploadBox, fileUploadState } from './FileUploadBox.tsx';
import styles from './FileUpload.module.css';

/**
 * Several files asked for: the FileUpload with `multiple` (see FileUpload). The
 * files chosen or dropped join a list, each with its size and its button to take it
 * away; the hidden input holds the whole list, so its form sends them all. With
 * `getProgress`, a file whose upload the app tells of shows how far it is.
 *
 * @returns file upload of several files
 */
export const FileUploadMultiple = ({
	'aria-invalid': ariaInvalid,
	id,
	accept,
	'aria-describedby': describedBy,
	className,
	disabled,
	error,
	getProgress,
	label,
	labels,
	maxFiles,
	maxSize,
	messages,
	multiple: _multiple,
	onChange,
	onValueChange,
	ref,
	required,
	requirements,
	...props
}: FileUploadMultipleProps) => {
	const texts = { ...useTexts().fileUploadMultiple, ...defined(labels) };
	const words = {
		...useTexts().fileUploadMultipleMessages,
		...defined(messages),
	};
	const input = useRef<HTMLInputElement>(null);
	const action = useRef<HTMLButtonElement>(null);
	// a change the box itself tells of: the list is already taken
	const isTelling = useRef(false);
	const [files, setFiles] = useState<readonly File[]>([]);
	const [problems, setProblems] = useState<readonly string[]>([]);
	const hasMessage = Boolean(error) || problems.length > 0;
	const field = useFileUploadField({
		'aria-invalid': ariaInvalid,
		id,
		'aria-describedby': describedBy,
		hasLabel: Boolean(label),
		hasMessage,
		hasRequirements: Boolean(requirements),
		required,
	});

	/** Leaves the list in the input, so its form sends every file of it. */
	const hold = (list: readonly File[]) => {
		const target = input.current;

		if (!target) return;

		const transfer = new DataTransfer();

		for (const file of list) transfer.items.add(file);

		target.files = transfer.files;
	};

	/** Tells of the list as the picker tells of a choice: a `change` that bubbles. */
	const tell = () => {
		isTelling.current = true;
		input.current?.dispatchEvent(new Event('change', { bubbles: true }));
		isTelling.current = false;
	};

	const keep = (list: readonly File[], refused: readonly string[]) => {
		setFiles(list);
		setProblems(refused);
		hold(list);

		if (list !== files) onValueChange?.([...list]);
	};

	/** Adds the files that can be taken; says why of each one that cannot. */
	const take = (incoming: readonly File[]) => {
		const list = [...files];
		const refused: string[] = [];
		let isFull = false;

		for (const file of incoming) {
			if (!isAccepted(file, accept))
				refused.push(words.type(file.name, accept ?? ''));
			else if (maxSize !== undefined && file.size > maxSize)
				refused.push(words.size(file.name, formatFileSize(maxSize)));
			else if (list.some((other) => isSameFile(other, file))) continue;
			else if (maxFiles !== undefined && list.length >= maxFiles)
				isFull = true;
			else list.push(file);
		}

		if (isFull && maxFiles !== undefined)
			refused.push(
				plural(maxFiles, ...words.count).replace(
					'{count}',
					formatNumber(maxFiles),
				),
			);

		keep(list.length === files.length ? files : list, refused);
	};

	const remove = (file: File) => {
		keep(
			files.filter((other) => other !== file),
			[],
		);
		tell();
		action.current?.focus();
	};

	// a reset form («Limpiar») leaves the box waiting for its files again
	useFormReset(input, () => {
		setProblems([]);

		if (files.length > 0) {
			setFiles([]);
			onValueChange?.([]);
		}
	});

	const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
		onChange?.(event);

		if (!isTelling.current) take([...(event.target.files ?? [])]);
	};

	const handleDrop = (dropped: FileList) => {
		take([...dropped]);
		tell();
	};

	return (
		<FileUploadBox
			action={action}
			actionLabel={files.length > 0 ? texts.add : texts.choose}
			className={className}
			describes={field.describes}
			disabled={disabled}
			input={
				<input
					{...props}
					{...field.inputProps}
					accept={accept}
					className={styles.input}
					disabled={disabled}
					id={field.inputId}
					multiple
					onChange={handleChange}
					onInvalid={(event) => {
						// said in the box, next to its button: the browser's own message
						// would hang from an input nobody sees
						event.preventDefault();
						setProblems([words.required]);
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
			state={fileUploadState(field.isInvalid, files.length > 0)}
		>
			{files.length > 0 && (
				<ul aria-label={texts.list} className={styles.files}>
					{files.map((file) => {
						const progress = getProgress?.(file);

						return (
							<li
								className={styles.item}
								key={`${file.name}-${file.size}-${file.lastModified}`}
							>
								<Icon name='check-circle' size='sm' />
								<span className={styles.name}>{file.name}</span>
								<span className={styles.size}>
									{formatFileSize(file.size)}
								</span>
								<Button
									disabled={disabled}
									icon='trash'
									iconOnly
									onClick={() => remove(file)}
									size='sm'
									variant='ghost'
								>
									{texts.remove(file.name)}
								</Button>
								{progress !== undefined && (
									<Progress
										className={styles.progress}
										label={texts.uploading(file.name)}
										value={progress}
									/>
								)}
							</li>
						);
					})}
				</ul>
			)}
			{hasMessage && (
				<div className={styles.error} id={field.errorId} role='alert'>
					{error && <p className={styles.problem}>{error}</p>}
					{problems.map((problem) => (
						<p className={styles.problem} key={problem}>
							{problem}
						</p>
					))}
				</div>
			)}
		</FileUploadBox>
	);
};

export interface FileUploadMultipleProps extends Omit<
	ComponentProps<'input'>,
	'children' | 'defaultValue' | 'multiple' | 'type' | 'value'
> {
	/** Asks for several files. */
	multiple: true;
	/** The files that can be taken, as the `accept` of a file input (`.pdf,image/*`). */
	accept?: string;
	/** What is wrong with the files, when only the server can tell. */
	error?: ReactNode;
	/** The documents asked for («Lab results»). Inside a Field, leave it out: the Field names the box. */
	label?: ReactNode;
	labels?: Partial<UiTexts['fileUploadMultiple']>;
	/** How many files at most. */
	maxFiles?: number;
	/** How heavy each file may be, in bytes. */
	maxSize?: number;
	messages?: Partial<UiTexts['fileUploadMultipleMessages']>;
	/** What the files must be, said before the attempt (format, size, how many). */
	requirements?: ReactNode;
	/**
	 * How far the app's upload of a file of the list is, from 0 to 100; `undefined` for
	 * one that is not being uploaded (no bar).
	 */
	getProgress?: (file: File) => number | undefined;
	/** The files taken, after each change of the list. */
	onValueChange?: (files: File[]) => void;
}
