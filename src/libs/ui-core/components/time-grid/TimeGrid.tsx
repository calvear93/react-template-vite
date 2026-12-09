import { type ComponentProps, useId, useRef } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import {
	type FieldGroupProps,
	useFieldGroup,
} from '../../internal/field/use-field-group.hook.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { gridSlots } from './time-grid.model.ts';
import control from '../../internal/control/control.module.css';
import styles from './TimeGrid.module.css';

/**
 * The times of an agenda to choose one from: «Available times», 08:00 to 13:00
 * every 20 minutes, some taken. Native radios in a `fieldset` named by its
 * `legend`, drawn as a grid of times that fits its width: one Tab stop, the arrows
 * move the choice (past the taken ones), a form sends the one chosen and a reset
 * puts the first one back. A taken time is shown crossed out and said as such
 * («08:20, taken»); it cannot be chosen.
 *
 * The times come from `start`, `end` (left out: when the last one is over) and
 * `interval`, or as `slots`. Its value is `HH:mm` (`''` for none). As every group it
 * names, describes and marks itself (`legend`, `hint`, `error`, `required`); inside a
 * Field, what it was not given comes from the Field, whose label names it.
 *
 * @example
 * ```tsx
 * <TimeGrid
 *   legend='Available times'
 *   name='time'
 *   start='08:00'
 *   end='13:00'
 *   interval={20}
 *   unavailable={taken}
 *   required
 * />
 * ```
 *
 * @returns grid of times
 */
export const TimeGrid = ({
	'aria-invalid': ariaInvalid,
	id: givenId,
	'aria-describedby': describedBy,
	'aria-label': ariaLabel,
	'aria-labelledby': labelledBy,
	className,
	defaultValue = '',
	disabled = false,
	end = '24:00',
	error,
	hint,
	interval = 30,
	labels,
	legend,
	name,
	onValueChange,
	required,
	slots,
	start = '00:00',
	unavailable = [],
	value,
	...props
}: TimeGridProps) => {
	const id = useId();
	const texts = { ...useTexts().timeGrid, ...defined(labels) };
	const first = useRef<HTMLInputElement>(null);
	const times = slots ?? gridSlots(start, end, interval);
	const group = useFieldGroup({
		'aria-invalid': ariaInvalid,
		id: givenId,
		'aria-describedby': describedBy,
		'aria-label': ariaLabel,
		'aria-labelledby': labelledBy,
		error,
		hint,
		legend,
		required,
	});
	const [selected, select] = useControllableState({
		defaultValue,
		onChange: onValueChange,
		value,
	});

	// a reset of its form puts the first choice back
	useFormReset(first, () => select(defaultValue));

	return (
		<fieldset
			{...props}
			aria-label={ariaLabel}
			className={cx(styles.root, className)}
			disabled={disabled}
			{...group.fieldset}
			role='radiogroup'
		>
			{group.hasLegend && (
				<legend className={styles.legend} id={group.legendId}>
					{legend}
					{group.required && (
						<span aria-hidden className={styles.mark}>
							*
						</span>
					)}
				</legend>
			)}

			{times.length === 0 ? (
				<p className={styles.empty}>{texts.empty}</p>
			) : (
				<div className={styles.slots}>
					{times.map((time, index) => {
						const isTaken = unavailable.includes(time);

						return (
							<label className={styles.slot} key={time}>
								<input
									// a taken time says so: a crossed-out text is not read
									aria-label={
										isTaken
											? `${time}, ${texts.taken}`
											: undefined
									}
									checked={time === selected}
									className={styles.input}
									disabled={isTaken}
									name={name ?? id}
									onChange={() => select(time)}
									ref={index === 0 ? first : undefined}
									required={group.required}
									type='radio'
									value={time}
								/>
								<span
									className={styles.face}
									data-taken={isTaken || undefined}
								>
									{time}
								</span>
							</label>
						);
					})}
				</div>
			)}

			{group.hasHint && (
				<span className={control.hint} id={group.hintId}>
					{hint}
				</span>
			)}
			<span
				aria-live='polite'
				className={control.error}
				id={group.errorId}
			>
				{error}
			</span>
		</fieldset>
	);
};

export interface TimeGridProps
	extends
		FieldGroupProps,
		Omit<
			ComponentProps<'fieldset'>,
			'children' | 'defaultValue' | 'onChange' | 'role'
		> {
	/** The time chosen at first, uncontrolled, and what a reset of its form puts back. */
	defaultValue?: string;
	/** When the agenda ends, `HH:mm` (`24:00` for midnight): the last time is before it. */
	end?: string;
	/** Minutes between one time and the next. */
	interval?: number;
	labels?: Partial<UiTexts['timeGrid']>;
	/** The name the chosen time is sent with. */
	name?: string;
	/** The times to choose from, `HH:mm`, instead of `start` / `end` / `interval`. */
	slots?: readonly string[];
	/** The first time of the agenda, `HH:mm`. */
	start?: string;
	/** The times that are taken: shown, said and never chosen. */
	unavailable?: readonly string[];
	/** The time chosen, controlled (`''` for none). */
	value?: string;
	onValueChange?: (value: string) => void;
}
