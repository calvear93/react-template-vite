import { cleanup, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { inChile } from '../../__mocks__/locale.mock.ts';
import { UI_TEXTS_ES } from '../../i18n/es.ts';
import { UiProvider } from '../../theme/Ui.provider.tsx';
import {
	type UnsavedChangesOptions,
	useUnsavedChanges,
} from './unsaved-changes.hook.ts';

inChile();

const FORM_DIALOG_LABELS = UI_TEXTS_ES.formDialog;
const QUESTION = FORM_DIALOG_LABELS.discardTitle;

/** Whether the browser would ask before the tab closes. */
const closeTab = () => {
	const event = new Event('beforeunload', { cancelable: true });

	window.dispatchEvent(event);

	return event.defaultPrevented;
};

const Form = ({
	isDirty,
	onAnswer,
	options,
}: {
	isDirty: boolean;
	options?: UnsavedChangesOptions;
	onAnswer: (isLeaving: boolean) => void;
}) => {
	const { confirmLeave } = useUnsavedChanges(isDirty, options);

	return (
		<button
			onClick={async () => onAnswer(await confirmLeave())}
			type='button'
		>
			Volver
		</button>
	);
};

const renderForm = (isDirty: boolean, options?: UnsavedChangesOptions) => {
	const onAnswer = vi.fn();

	render(
		<UiProvider>
			<Form isDirty={isDirty} onAnswer={onAnswer} options={options} />
		</UiProvider>,
	);

	return onAnswer;
};

const leave = () =>
	userEvent.click(screen.getByRole('button', { name: 'Volver' }));

describe(useUnsavedChanges, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('lets the tab close without a question while nothing changed', () => {
		renderForm(false);

		expect(closeTab()).toBe(false);
	});

	test('makes the browser ask before the tab closes only while there are changes', () => {
		const { rerender, unmount } = renderHook(
			({ isDirty }) => useUnsavedChanges(isDirty),
			{ initialProps: { isDirty: true }, wrapper: UiProvider },
		);

		expect(closeTab()).toBe(true);

		rerender({ isDirty: false });

		expect(closeTab()).toBe(false);

		rerender({ isDirty: true });
		unmount();

		expect(closeTab()).toBe(false);
	});

	test('leaves without asking when nothing changed', async () => {
		const onAnswer = renderForm(false);

		await leave();

		expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true);
		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
	});

	test('asks with the words of FormDialog, and leaves when the changes are dropped', async () => {
		const onAnswer = renderForm(true);

		await leave();

		const question = await screen.findByRole('alertdialog', {
			name: QUESTION,
		});

		expect(question).toHaveTextContent(FORM_DIALOG_LABELS.discardMessage);
		expect(onAnswer).not.toHaveBeenCalled();

		await userEvent.click(
			screen.getByRole('button', { name: FORM_DIALOG_LABELS.discard }),
		);

		await vi.waitFor(() =>
			expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true),
		);
	});

	test('stays when the answer is to keep editing', async () => {
		const onAnswer = renderForm(true);

		await leave();
		await screen.findByRole('alertdialog', { name: QUESTION });
		await userEvent.click(
			screen.getByRole('button', {
				name: FORM_DIALOG_LABELS.keepEditing,
			}),
		);

		await vi.waitFor(() =>
			expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false),
		);
	});

	test('takes other texts, the ones not given staying as they are', async () => {
		renderForm(true, {
			labels: { discard: undefined, discardTitle: '¿Salir sin guardar?' },
		});

		await leave();

		await expect(
			screen.findByRole('alertdialog', { name: '¿Salir sin guardar?' }),
		).resolves.toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: FORM_DIALOG_LABELS.discard }),
		).toBeInTheDocument();
	});

	test('throws outside of UiProvider', () => {
		const onError = vi.spyOn(console, 'error').mockImplementation(() => {
			// React logs the error it rethrows
		});

		expect(() => renderHook(() => useUnsavedChanges(true))).toThrow(
			'UiProvider must wrap current context',
		);

		onError.mockRestore();
	});
});
