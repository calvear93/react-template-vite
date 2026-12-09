import {
	type ComponentProps,
	type SubmitEvent,
	use,
	useId,
	useState,
	useTransition,
} from 'react';
import { UiContextException } from '../../exceptions/ui-context.exception.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { DialogsContext } from '../alert-dialog/dialogs.context.ts';
import { ErrorAlert } from '../alert/Alert.tsx';
import {
	type AsyncState,
	asyncStatus,
} from '../async-section/async-section.model.ts';
import { AsyncSection } from '../async-section/AsyncSection.tsx';
import { Button, type ButtonProps } from '../button/Button.tsx';
import { Dialog, type DialogProps } from '../dialog/Dialog.tsx';
import styles from './FormDialog.module.css';

/**
 * A dialog with a form that saves. `onSubmit` gets the form's data; while it runs
 * the dialog cannot be closed and its button is busy. If it throws, the error is
 * shown inside and the dialog stays open, so nothing typed is lost; if it
 * resolves, the dialog closes.
 *
 * With `isDirty`, a way out that is not a save (Cancel, Escape, the veil, the
 * close button) asks first whether to drop the changes, through the dialogs of
 * UiProvider. With `load`, the fields wait for the data they need (the options
 * of a select, the record to edit): a loader in their place, or the error with
 * «Retry», and the save is disabled until it is there.
 *
 * @example
 * ```tsx
 * <FormDialog open={isOpen} onOpenChange={setIsOpen} title='Edit worker'
 *   isDirty={isDirty} load={{ isLoading, error, onRetry: reload }}
 *   onSubmit={async (data) => { await api.updateWorker(id, data); }}>
 *   <Field label='Name' required><Input name='name' /></Field>
 *   <Field label='Email' required><Input name='email' type='email' /></Field>
 * </FormDialog>
 * ```
 *
 * @returns dialog with a form
 */
export const FormDialog = ({
	children,
	errorTitle,
	formProps,
	isDirty = false,
	labels,
	load,
	onOpenChange,
	onSubmit,
	submitLabel,
	submitVariant = 'solid',
	...props
}: FormDialogProps) => {
	const kit = useTexts();
	const texts: FormDialogTexts = {
		cancel: kit.dialog.cancel,
		close: kit.dialog.close,
		...kit.formDialog,
		...defined(labels),
	};
	const dialogs = use(DialogsContext);
	const formId = useId();
	const [error, setError] = useState<unknown>();
	const [isPending, startTransition] = useTransition();
	const isLoaded = !load || asyncStatus(load) === 'ready';

	const close = () => {
		setError(undefined);
		onOpenChange(false);
	};

	// every way out that is not a save: with changes, it asks before dropping them
	const requestClose = async () => {
		if (isPending) return;

		if (isDirty) {
			if (!dialogs) throw new UiContextException();

			const isSure = await dialogs.confirm({
				confirmLabel: texts.discard,
				labels: { cancel: texts.keepEditing },
				message: texts.discardMessage,
				title: texts.discardTitle,
				tone: 'warning',
			});

			if (!isSure) return;
		}

		close();
	};

	const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();

		if (!isLoaded) return;

		const form = event.currentTarget;

		setError(undefined);
		startTransition(async () => {
			try {
				await onSubmit(new FormData(form), form);
				close();
			} catch (error_) {
				setError(error_);
			}
		});
	};

	return (
		<Dialog
			footer={
				<>
					<Button
						disabled={isPending}
						onClick={() => void requestClose()}
						variant='ghost'
					>
						{texts.cancel}
					</Button>
					<Button
						disabled={!isLoaded}
						form={formId}
						loading={isPending}
						type='submit'
						variant={submitVariant}
					>
						{submitLabel ?? kit.dialog.submit}
					</Button>
				</>
			}
			labels={{ close: texts.close }}
			locked={isPending}
			onOpenChange={(open) => {
				if (open) onOpenChange(open);
				else void requestClose();
			}}
			{...props}
		>
			<form
				{...formProps}
				className={cx(styles.form, formProps?.className)}
				id={formId}
				onSubmit={handleSubmit}
			>
				{load ? (
					<AsyncSection
						className={styles.form}
						loader='spinner'
						{...load}
					>
						{children}
					</AsyncSection>
				) : (
					children
				)}
				{error !== undefined && (
					<ErrorAlert error={error} title={errorTitle} />
				)}
			</form>
		</Dialog>
	);
};

/** The texts of a FormDialog: the question before dropping changes, and the «Cancel» and «Close» of its dialog. */
export type FormDialogTexts = Pick<UiTexts['dialog'], 'cancel' | 'close'> &
	UiTexts['formDialog'];

export interface FormDialogProps extends Omit<
	DialogProps,
	'footer' | 'labels' | 'locked' | 'onSubmit'
> {
	/** The title of the error when the error thrown has none. */
	errorTitle?: string;
	/** Props for the `<form>` (e.g. `noValidate`, `aria-label`). */
	formProps?: Omit<ComponentProps<'form'>, 'id' | 'onSubmit'>;
	/** Something was changed: closing without saving asks first. Needs UiProvider. */
	isDirty?: boolean;
	/** Its «Cancel» and «Close», and the texts of the question before dropping the changes. */
	labels?: Partial<FormDialogTexts>;
	/** The data the fields need: they wait for it, and the save with them. */
	load?: Omit<AsyncState, 'isEmpty'>;
	/** What saving is called on its button. Default: «Save». */
	submitLabel?: string;
	submitVariant?: ButtonProps['variant'];
	/** Saves the form. Resolving closes the dialog; throwing shows the error inside. */
	onSubmit: (data: FormData, form: HTMLFormElement) => Promise<unknown>;
}
