import { useEffect } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { useDialogs } from '../alert-dialog/dialogs.hook.ts';

/**
 * Keeps what the person typed from being lost by accident. While `isDirty`, the
 * browser asks before the tab is closed or reloaded (its own question: a page
 * cannot word it). For a way out inside the app, `confirmLeave()` asks with the
 * dialog of UiProvider, in the words FormDialog uses to drop changes, and
 * resolves `true` when the person chooses to leave; clean, it resolves `true`
 * without asking.
 *
 * The kit does not know the app's router: call `confirmLeave` from whatever
 * blocks its navigation (a blocker of the router, a «Back» button).
 *
 * @example
 * ```tsx
 * const { confirmLeave } = useUnsavedChanges(isDirty);
 *
 * const goBack = async () => {
 *   if (await confirmLeave()) navigate('/orders');
 * };
 * ```
 *
 * @param isDirty - something was changed and not saved
 * @param options - the texts of the question
 *
 * @throws {UiContextException} outside of UiProvider
 *
 * @returns the function that asks before leaving
 */
export const useUnsavedChanges = (
	isDirty: boolean,
	{ labels }: UnsavedChangesOptions = {},
) => {
	const { confirm } = useDialogs();
	const texts = { ...useTexts().formDialog, ...defined(labels) };

	useEffect(() => {
		if (!isDirty) return;

		// preventing it is what makes the browser ask
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();

		window.addEventListener('beforeunload', warn);

		return () => window.removeEventListener('beforeunload', warn);
	}, [isDirty]);

	const confirmLeave = async () => {
		if (!isDirty) return true;

		const isLeaving = await confirm({
			confirmLabel: texts.discard,
			labels: { cancel: texts.keepEditing },
			message: texts.discardMessage,
			title: texts.discardTitle,
			tone: 'warning',
		});

		return isLeaving;
	};

	return { confirmLeave };
};

export interface UnsavedChangesOptions {
	/** The texts of the question: those of FormDialog by default. */
	labels?: Partial<UiTexts['formDialog']>;
}
