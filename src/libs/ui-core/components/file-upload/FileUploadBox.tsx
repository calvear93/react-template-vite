import { type ReactNode, type RefObject, useState } from 'react';
import { cx } from '../../internal/cx.ts';
import { Button } from '../button/Button.tsx';
import styles from './FileUpload.module.css';

/** The look of the box: something is wrong, a file is chosen, or it waits for one. */
export const fileUploadState = (isWrong: boolean, isChosen: boolean) => {
	if (isWrong) return 'error';

	return isChosen ? 'chosen' : 'waiting';
};

/**
 * The ids of the parts of a file upload, from the one of its input: the label that
 * names the box, the requirements and the error its button is described by.
 *
 * @param inputId - the id of the input
 *
 * @returns the id of each part
 */
export const fileUploadIds = (inputId: string) => ({
	errorId: `${inputId}-error`,
	labelId: `${inputId}-label`,
	requirementsId: `${inputId}-requirements`,
});

/**
 * What the upload of one file and the one of several share: the dashed box, a group
 * named by its label; the label with the mark of a required one; the requirements;
 * the button that opens the picker, described by them and by the error; and the
 * drag that marks the box and gives what was dropped. Each upload draws the rest:
 * its files and its error as `children`, its hidden input as `input`.
 *
 * @returns the box of a file upload
 */
export const FileUploadBox = ({
	inputId,
	action,
	actionLabel,
	children,
	className,
	disabled,
	extraAction,
	hasError,
	input,
	label,
	onChoose,
	onDropFiles,
	required,
	requirements,
	state,
}: FileUploadBoxProps) => {
	const { errorId, labelId, requirementsId } = fileUploadIds(inputId);
	const [isDragging, setIsDragging] = useState(false);

	return (
		<div
			aria-labelledby={labelId}
			className={cx(styles.root, className)}
			data-disabled={disabled || undefined}
			data-dragging={isDragging || undefined}
			data-state={state}
			onDragLeave={() => setIsDragging(false)}
			onDragOver={(event) => {
				event.preventDefault();
				setIsDragging(!disabled);
			}}
			onDrop={(event) => {
				const dropped = event.dataTransfer.files;

				event.preventDefault();
				setIsDragging(false);

				if (disabled || dropped.length === 0) return;

				onDropFiles(dropped);
			}}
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
				{children}
			</div>

			<div className={styles.actions}>
				<Button
					aria-describedby={cx(
						labelId,
						Boolean(requirements) && requirementsId,
						hasError && errorId,
					)}
					disabled={disabled}
					icon='upload'
					onClick={onChoose}
					ref={action}
					size='sm'
					variant='outlined'
				>
					{actionLabel}
				</Button>
				{extraAction}
			</div>

			{input}
		</div>
	);
};

interface FileUploadBoxProps {
	/** The id of that input: the other ids come from it. */
	inputId: string;
	/** The button that opens the picker: the focus goes back to it. */
	action: RefObject<HTMLButtonElement | null>;
	/** The text of that button. */
	actionLabel: ReactNode;
	/** The hidden `<input type='file'>`. */
	input: ReactNode;
	/** Which document it is. */
	label: ReactNode;
	/** The look of the box. */
	state: ReturnType<typeof fileUploadState>;
	/** The files chosen and what is wrong with them. */
	children?: ReactNode;
	className?: string;
	disabled?: boolean;
	/** Another action beside the button (taking the file away). */
	extraAction?: ReactNode;
	/** Whether an error is shown: the button is described by it. */
	hasError?: boolean;
	required?: boolean;
	/** What the file must be, said before the attempt. */
	requirements?: ReactNode;
	/** Opens the picker. */
	onChoose: () => void;
	/** Hears the files dropped on the box (never while disabled, never none). */
	onDropFiles: (files: FileList) => void;
}
