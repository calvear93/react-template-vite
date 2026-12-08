import {
	type ComponentProps,
	type ReactNode,
	type SubmitEvent,
	useId,
	useRef,
} from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { ActionBar } from '../action-bar/ActionBar.tsx';
import { ErrorAlert } from '../alert/Alert.tsx';
import { Button } from '../button/Button.tsx';
import { type Step, Stepper } from '../stepper/Stepper.tsx';
import { useWizard } from './wizard.hook.ts';
import styles from './Wizard.module.css';

/** One step of a Wizard. */
export interface WizardStep {
	/** Its fields: they stay in the form while other steps are shown. */
	content: ReactNode;
	/** Its name, in the Stepper and as the heading of the step. */
	title: string;
	/** A line under its heading. */
	description?: ReactNode;
	/** Its state in the Stepper; the steps already passed are `done` by default. */
	state?: Step['state'];
	/**
	 * Checks the step before going on, with the data of the whole form: `false`
	 * (or a promise of it) stays on the step, a throw shows its error.
	 */
	onNext?: (data: FormData) => unknown;
}

/**
 * A process in steps: the Stepper on top, the step in progress with its heading,
 * and an ActionBar with «Back» and «Next» («Submit» on the last step).
 * The steps are one form: every step stays mounted (the others `hidden`), so what
 * was typed survives going back, and `onSubmit` gets the data of all of them.
 *
 * «Next» (or Enter in a field) asks the step's `onNext` first; while it or
 * `onSubmit` runs, the actions are busy, and what they throw is shown above them.
 * At each change of step the focus goes to its heading. The step is controlled
 * with `step` + `onStepChange`, or kept by the Wizard from `defaultStep`.
 *
 * `allowStepJump` makes the steps of the Stepper buttons: every step before the
 * one in progress, and after it those already reached. A jump forward asks the
 * `onNext` of each step on the way, in order, and stops at one that says no.
 *
 * The form does not stop on the browser's own checks (`noValidate`): a hidden
 * step could not show them. Check each step in its `onNext` and show the errors in
 * its Fields.
 *
 * @example
 * ```tsx
 * <Wizard onSubmit={(data) => api.sendRefund(data)} steps={[
 *   { title: 'Worker', content: <WorkerFields />, onNext: checkWorker },
 *   { title: 'Expenses', content: <ExpenseFields /> },
 *   { title: 'Review', content: <Summary /> },
 * ]} />
 * ```
 *
 * @returns wizard
 */
export const Wizard = ({
	allowStepJump = false,
	className,
	defaultStep = 0,
	headingLevel = 2,
	labels,
	onStepChange,
	onSubmit,
	ref,
	secondary,
	status,
	step,
	steps,
	stickyActions = true,
	...props
}: WizardProps) => {
	const texts = { ...useTexts().wizard, ...defined(labels) };
	const headingId = useId();
	const form = useRef<HTMLFormElement>(null);
	const {
		back,
		current,
		error,
		goTo,
		heading,
		isLast,
		isPending,
		next,
		reached,
	} = useWizard({ defaultStep, onStepChange, onSubmit, step, steps });
	const Heading = `h${headingLevel}` as const;
	const shown = steps[current];

	const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		void next(event.currentTarget);
	};

	return (
		<form
			className={cx(styles.root, className)}
			noValidate
			onSubmit={handleSubmit}
			ref={mergeRefs(form, ref)}
			{...props}
		>
			<Stepper
				current={current}
				steps={steps.map((item, index) => ({
					state: item.state ?? (index < current ? 'done' : undefined),
					title: item.title,
					onSelect:
						allowStepJump && index <= reached
							? () => {
									if (form.current)
										void goTo(index, form.current);
								}
							: undefined,
				}))}
			/>

			<section aria-labelledby={headingId} className={styles.step}>
				<header className={styles.header}>
					<Heading
						className={styles.heading}
						id={headingId}
						ref={heading}
						tabIndex={-1}
					>
						{shown?.title}
					</Heading>
					{shown?.description && (
						<p className={styles.description}>
							{shown.description}
						</p>
					)}
				</header>

				{steps.map((item, index) => (
					<div
						className={styles.panel}
						data-step={index}
						hidden={index !== current}
						// the steps of a process do not reorder: the index is a stable key
						key={index}
					>
						{item.content}
					</div>
				))}
			</section>

			{error !== undefined && (
				<ErrorAlert error={error} title={texts.error} />
			)}

			<ActionBar
				secondary={
					(current > 0 || secondary) && (
						<>
							{secondary}
							{current > 0 && (
								<Button
									disabled={isPending}
									icon='arrow-left'
									onClick={back}
									variant='outlined'
								>
									{texts.back}
								</Button>
							)}
						</>
					)
				}
				status={status}
				sticky={stickyActions}
			>
				<Button
					icon={isLast ? 'send' : undefined}
					iconEnd={isLast ? undefined : 'arrow-right'}
					loading={isPending}
					type='submit'
				>
					{isLast ? texts.submit : texts.next}
				</Button>
			</ActionBar>
		</form>
	);
};

export interface WizardProps extends Omit<
	ComponentProps<'form'>,
	'children' | 'onSubmit'
> {
	/** The steps, in order. */
	steps: readonly WizardStep[];
	/**
	 * Makes the steps of the Stepper buttons: back to any step, forward to one
	 * already reached (through the checks of the steps on the way).
	 */
	allowStepJump?: boolean;
	/** The step it starts at, uncontrolled (from 0). */
	defaultStep?: number;
	/** The level of the heading of each step. */
	headingLevel?: 2 | 3 | 4;
	/** Its texts: the actions and the title of an error. */
	labels?: Partial<UiTexts['wizard']>;
	/** More actions at the start of the bar, before «Back» («Cancel», «Save draft»). */
	secondary?: ReactNode;
	/** A short state of the work in the bar («Draft saved at 10:42»). */
	status?: ReactNode;
	/** The step in progress, controlled (from 0). */
	step?: number;
	/** Keeps the actions at the bottom of what scrolls while the step goes on under them. */
	stickyActions?: boolean;
	/** Sends the whole form from the last step; a throw shows its error. */
	onSubmit: (data: FormData) => unknown;
	onStepChange?: (step: number) => void;
}
