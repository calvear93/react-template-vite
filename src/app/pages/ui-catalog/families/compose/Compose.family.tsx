import {
	FormSectionsExample,
	LoadedDialogExample,
	RepeaterExample,
	WizardExample,
} from './flows.examples.tsx';
import { FormDialogExample } from './form-dialog.examples.tsx';
import { NativeFormExample } from './form.examples.tsx';

/**
 * Whole forms, by sections, by steps or in a dialog.
 *
 * @returns examples of the family
 */
export const ComposeFamily = () => (
	<>
		<NativeFormExample />
		<FormDialogExample />
		<LoadedDialogExample />
		<FormSectionsExample />
		<RepeaterExample />
		<WizardExample />
	</>
);
