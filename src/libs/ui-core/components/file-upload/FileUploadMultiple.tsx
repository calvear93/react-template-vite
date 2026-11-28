import {
	type ChangeEvent,
	type ComponentProps,
	type DragEvent,
	type ReactNode,
	useId,
	useRef,
	useState,
} from 'react';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { plural } from '../../internal/plural.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { Button } from '../button/Button.tsx';
import { formatFileSize, isAccepted, isSameFile } from './file-upload.model.ts';
import styles from './FileUpload.module.css';

/** The look of the box: something is wrong, files are chosen, or it waits for them. */
const stateOf = (isWrong: boolean, isChosen: boolean) => {
	if (isWrong) return 'error';

	return isChosen ? 'chosen' : 'waiting';
};

/**
 * Several files asked for: the FileUpload with `multiple` (see FileUpload). The
 * files chosen or dropped join a list, each with its size and its button to take it
 * away; the hidden input holds the whole list, so its form sends them all.
 *
 * @returns file upload of several files
 */
export const FileUploadMultiple = ({
	id,
	accept,
	className,
	disabled,
	error,
	label,
	labels,
	maxFiles,
	maxSize,
	messages,
	multiple: _multiple,
	onChange,
	onFilesChange,
	ref,
	required = false,
	requirements,
	...props
}: FileUploadMultipleProps) => {
	const generatedId = useId();
	const inputId = id ?? generatedId;
	const labelId = `${inputId}-label`;
	const requirementsId = `${inputId}-requirements`;
	const errorId = `${inputId}-error`;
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
	const [isDragging, setIsDragging] = useState(false);
	const said = [...(error ? [error] : []), ...problems];

	/** Leaves the list in the input, so its form sends every file of it. */
	const hold = (list: readonly File[]) => {
		const field = input.current;

		if (!field) return;

		const transfer = new DataTransfer();

		for (const file of list) transfer.items.add(file);

		field.files = transfer.files;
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

		if (list !== files) onFilesChange?.([...list]);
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
			onFilesChange?.([]);
		}
	});

	const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
		onChange?.(event);

		if (!isTelling.current) take([...(event.target.files ?? [])]);
	};

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		const dropped = [...event.dataTransfer.files];

		event.preventDefault();
		setIsDragging(false);

		if (disabled || dropped.length === 0) return;

		take(dropped);
		tell();
	};

	return (
		<div
			aria-labelledby={labelId}
			className={cx(styles.root, className)}
			data-disabled={disabled || undefined}
			data-dragging={isDragging || undefined}
			data-state={stateOf(said.length > 0, files.length > 0)}
			onDragLeave={() => setIsDragging(false)}
			onDragOver={(event) => {
				event.preventDefault();
				setIsDragging(!disabled);
			}}
			onDrop={handleDrop}
			role='group'
		>
			<div className={styles.body}>
				<label className={styles.label} htmlFor={inputId} id={labelId}>
					{label}
					{required && (
						<span aria-hidden className={styles.required}>
							*
						</span>
					)}
				</label>
				{requirements && (
					<p className={styles.requirements} id={requirementsId}>
						{requirements}
					</p>
				)}
				{files.length > 0 && (
					<ul aria-label={texts.list} className={styles.files}>
						{files.map((file) => (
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
							</li>
						))}
					</ul>
				)}
				{said.length > 0 && (
					<div className={styles.error} id={errorId} role='alert'>
						{said.map((problem) => (
							<p className={styles.problem} key={problem}>
								{problem}
							</p>
						))}
					</div>
				)}
			</div>

			<div className={styles.actions}>
				<Button
					aria-describedby={cx(
						labelId,
						Boolean(requirements) && requirementsId,
						said.length > 0 && errorId,
					)}
					disabled={disabled}
					icon='upload'
					onClick={() => input.current?.click()}
					ref={action}
					size='sm'
					variant='outlined'
				>
					{files.length > 0 ? texts.add : texts.choose}
				</Button>
			</div>

			<input
				{...props}
				accept={accept}
				className={styles.input}
				disabled={disabled}
				id={inputId}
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
				required={required}
				tabIndex={-1}
				type='file'
			/>
		</div>
	);
};

export interface FileUploadMultipleProps extends Omit<
	ComponentProps<'input'>,
	'children' | 'multiple' | 'type' | 'value'
> {
	/** The documents asked for («Exámenes»). */
	label: ReactNode;
	/** Asks for several files. */
	multiple: true;
	/** The files that can be taken, as the `accept` of a file input (`.pdf,image/*`). */
	accept?: string;
	/** What is wrong with the files, when only the server can tell. */
	error?: string;
	labels?: Partial<UiTexts['fileUploadMultiple']>;
	/** How many files at most. */
	maxFiles?: number;
	/** How heavy each file may be, in bytes. */
	maxSize?: number;
	messages?: Partial<UiTexts['fileUploadMultipleMessages']>;
	/** What the files must be, said before the attempt (format, size, how many). */
	requirements?: ReactNode;
	/** The files taken, after each change of the list. */
	onFilesChange?: (files: File[]) => void;
}
