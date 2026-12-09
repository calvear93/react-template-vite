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
 * What the upload of one file and the one of several share: the dashed box, a group
 * named by its label (or by the one of its Field); the label with the mark of a
 * required one; the requirements; the button that opens the picker, described by
 * them and by the error; and the drag that marks the box and gives what was
 * dropped. Each upload draws the rest: its files and its error as `children`, its
 * hidden input as `input`.
 *
 * @returns the box of a file upload
 */
export const FileUploadBox = ({
	inputId,
	labelId,
	nameId,
	requirementsId,
	action,
	actionLabel,
	children,
	className,
	describes,
	disabled,
	extraAction,
	input,
	label,
	onChoose,
	onDropFiles,
	required,
	requirements,
	state,
}: FileUploadBoxProps) => {
	const [isDragging, setIsDragging] = useState(false);

	return (
		<div
			aria-labelledby={nameId}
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
				{label && (
					<label
						className={styles.label}
						htmlFor={inputId}
						id={labelId}
					>
						{label}
						{required && (
							<span aria-hidden className={styles.required}>
								*
							</span>
						)}
					</label>
				)}
				{requirements && (
					<p className={styles.requirements} id={requirementsId}>
						{requirements}
					</p>
				)}
				{children}
			</div>

			<div className={styles.actions}>
				<Button
					aria-describedby={cx(nameId, describes)}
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
	/** The id of the hidden input: its label points to it. */
	inputId: string;
	/** The id of the label of the box. */
	labelId: string;
	/** The id of what names the box: its label, or the one of its Field. */
	nameId?: string;
	/** The id of its requirements. */
	requirementsId: string;
	/** The button that opens the picker: the focus goes back to it. */
	action: RefObject<HTMLButtonElement | null>;
	/** The text of that button. */
	actionLabel: ReactNode;
	/** The hidden `<input type='file'>`. */
	input: ReactNode;
	/** The look of the box. */
	state: ReturnType<typeof fileUploadState>;
	/** The files chosen and what is wrong with them. */
	children?: ReactNode;
	className?: string;
	/** The ids of what describes the button after the name: requirements, error, the Field's texts. */
	describes?: string;
	disabled?: boolean;
	/** Another action beside the button (taking the file away). */
	extraAction?: ReactNode;
	/** Which document it is. Without it the box is named by `nameId` alone. */
	label?: ReactNode;
	required?: boolean;
	/** What the file must be, said before the attempt. */
	requirements?: ReactNode;
	/** Opens the picker. */
	onChoose: () => void;
	/** Hears the files dropped on the box (never while disabled, never none). */
	onDropFiles: (files: FileList) => void;
}
