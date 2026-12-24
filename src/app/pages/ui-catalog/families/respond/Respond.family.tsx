import { AsyncExample } from './async.examples.tsx';
import { IdleWarningExample } from './idle.examples.tsx';
import {
	AlertExample,
	InfoNoteExample,
	LoadingOverlayExample,
} from './messages.examples.tsx';
import { ToastMotionExample } from './toast-motion.examples.tsx';
import { ToastExample } from './toast.examples.tsx';
import {
	LoadingExample,
	RingProgressExample,
	SpinnerVariantsExample,
	WaitingExample,
} from './waiting.examples.tsx';

/**
 * Messages, waits and progress: what the app answers.
 *
 * @returns examples of the family
 */
export const RespondFamily = () => (
	<>
		<AlertExample />
		<InfoNoteExample />
		<ToastExample />
		<ToastMotionExample />
		<WaitingExample />
		<SpinnerVariantsExample />
		<LoadingExample />
		<LoadingOverlayExample />
		<RingProgressExample />
		<AsyncExample />
		<IdleWarningExample />
	</>
);
