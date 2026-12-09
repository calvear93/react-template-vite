import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { defined } from '../../internal/defined.ts';
import { AlertDialog } from '../alert-dialog/AlertDialog.tsx';
import { useIdle, type UseIdleOptions } from './idle-warning.hook.ts';
import { formatCountdown } from './idle-warning.model.ts';
import styles from './IdleWarning.module.css';

/**
 * The warning before a session ends by inactivity: after `timeout - warnBefore`
 * milliseconds without activity, an alert dialog «Your session is about to expire»
 * counts down the time left. «Stay signed in» (where the focus starts, and what
 * Escape does) starts the count again in every tab of the app; «Sign out»
 * calls `onSignOut` at once; at zero `onTimeout` runs. Mounted once, where there
 * is a session (in the layout); `disabled` while no one is signed in. The count
 * is `useIdle()`, which an app may use alone for a warning of its own.
 *
 * @example
 * ```tsx
 * <IdleWarning
 *   timeout={15 * 60_000}
 *   warnBefore={60_000}
 *   disabled={!auth.isSignedIn}
 *   onTimeout={() => auth.signOut({ reason: 'idle' })}
 *   onSignOut={() => auth.signOut()}
 * />
 * ```
 *
 * @returns the warning, while it is due
 */
export const IdleWarning = ({
	labels,
	onSignOut,
	onTimeout,
	...options
}: IdleWarningProps) => {
	const texts = { ...useTexts().idleWarning, ...defined(labels) };
	const idle = useIdle({ ...options, onTimeout });

	return (
		<AlertDialog
			confirmLabel={texts.stay}
			focus='confirm'
			labels={{ cancel: texts.signOut }}
			onCancel={() => {
				idle.end();
				(onSignOut ?? onTimeout)();
			}}
			onConfirm={idle.stay}
			onKeyDown={(event) => {
				// Escape is the person answering: they are there, the session goes on
				if (event.key !== 'Escape') return;

				event.preventDefault();
				idle.stay();
			}}
			onOpenChange={() => {
				// open while warned: an answer above ends the warning
			}}
			open={idle.isWarning}
			title={texts.title}
			tone='warning'
		>
			<p className={styles.message}>
				{texts.message(formatCountdown(idle.remaining))}
			</p>
		</AlertDialog>
	);
};

export interface IdleWarningProps extends Omit<UseIdleOptions, 'onTimeout'> {
	labels?: Partial<UiTexts['idleWarning']>;
	/** Ends the session once the time is over (sign out, back to the start of a kiosk). */
	onTimeout: () => void;
	/** Ends the session when the person chooses «Sign out». Default: `onTimeout`. */
	onSignOut?: () => void;
}
