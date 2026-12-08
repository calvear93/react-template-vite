import { type ReactNode, useId } from 'react';
import { useTexts } from '../../i18n/texts.hook.ts';
import { Icon } from '../../icon/Icon.tsx';
import { cx } from '../../internal/cx.ts';
import { Modal, type ModalProps } from '../../internal/modal/Modal.tsx';
import { ScrollArea } from '../../internal/scroll-area/ScrollArea.tsx';
import styles from './Dialog.module.css';

/**
 * A short task or a decision over the page. Modal: the focus stays inside and goes
 * back to what opened it. Escape, the veil and its close button ask to close through
 * `onOpenChange(false)`: the parent owns `open`.
 *
 * For a form that saves, use FormDialog; to confirm what cannot be undone,
 * AlertDialog or `useConfirm()`; for a secondary task beside the page, Drawer.
 *
 * @example
 * ```tsx
 * <Dialog open={isOpen} onOpenChange={setIsOpen} title='Report details'
 *   footer={<Button onClick={() => setIsOpen(false)}>Got it</Button>}>
 *   …
 * </Dialog>
 * ```
 *
 * @returns dialog
 */
export const Dialog = ({
	children,
	className,
	closeLabel,
	description,
	footer,
	locked,
	onOpenChange,
	size = 'md',
	title,
	...props
}: DialogProps) => {
	const texts = useTexts().dialog;
	const id = useId();

	return (
		<Modal
			aria-describedby={description ? `${id}-description` : undefined}
			aria-labelledby={`${id}-title`}
			locked={locked}
			onOpenChange={onOpenChange}
			{...props}
		>
			<div className={cx(styles.panel, styles[size], className)}>
				<h2 className={styles.title} id={`${id}-title`}>
					{title}
				</h2>
				{description && (
					<p className={styles.description} id={`${id}-description`}>
						{description}
					</p>
				)}
				{children && (
					<ScrollArea className={styles.body}>{children}</ScrollArea>
				)}
				{footer && <div className={styles.footer}>{footer}</div>}

				<button
					aria-label={closeLabel ?? texts.close}
					className={styles.close}
					disabled={locked}
					onClick={() => onOpenChange(false)}
					type='button'
				>
					<Icon name='close' size='sm' />
				</button>
			</div>
		</Modal>
	);
};

export interface DialogProps extends Omit<
	ModalProps,
	'aria-describedby' | 'aria-labelledby' | 'title'
> {
	/** Names the dialog. */
	title: ReactNode;
	closeLabel?: string;
	/** A line under the title that describes the dialog. */
	description?: ReactNode;
	/** The actions of the dialog, at its bottom. */
	footer?: ReactNode;
	size?: 'lg' | 'md' | 'sm';
}
