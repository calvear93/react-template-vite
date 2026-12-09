import { useId, useRef, useState } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { clamp } from '../../internal/clamp.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import {
	type FieldGroupProps,
	useFieldGroup,
} from '../../internal/field/use-field-group.hook.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import control from '../../internal/control/control.module.css';
import styles from './Rating.module.css';

/** The texts of a Rating: what an empty read-only one says, and the name of each value. */
export type RatingLabels = UiTexts['rating'];

/** The shape of a star (lucide's `star`), filled or drawn by the stylesheet. */
const STAR =
	'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z';

const Star = ({ className }: { className?: string }) => (
	<svg
		aria-hidden
		className={cx(styles.glyph, className)}
		focusable='false'
		strokeLinejoin='round'
		viewBox='0 0 24 24'
	>
		<path d={STAR} />
	</svg>
);

/** A score to read: each star drawn twice, the filled one clipped to its share. */
const RatingImage = ({
	className,
	label,
	size,
	stars,
	value,
}: {
	className: string | undefined;
	label: string;
	size: string;
	stars: readonly number[];
	value: number | null;
}) => (
	<span
		aria-label={label}
		className={cx(styles.root, styles.readOnly, className)}
		data-size={size}
		data-value={value ?? undefined}
		role='img'
	>
		{stars.map((star) => (
			<span className={styles.star} key={star}>
				<Star />
				<span
					className={styles.share}
					style={{
						inlineSize: `${clamp((value ?? 0) - star + 1, 0, 1) * 100}%`,
					}}
				>
					<Star className={styles.filled} />
				</span>
			</span>
		))}
	</span>
);

/**
 * A score of a few stars: how the attention was, how useful a page. Native radios
 * in a fieldset named by its `legend`, drawn as stars: a press or the arrows
 * choose, the stars up to the one under the pointer show what a press would give,
 * and the name of the value chosen is written beside them. `valueLabels` names each
 * value («Very bad» … «Very good»); otherwise each is «n of max».
 *
 * A press on the star chosen takes the score away, unless it is `required`:
 * `onValueChange` then says `null`, as it does when a reset of its form leaves it
 * without one. `name` sends the value with its form; `required` asks for one.
 *
 * As every group it takes `legend`, `hint`, `error` and `required`; inside a Field,
 * what it was not given comes from the Field, whose label names it.
 *
 * `readOnly` shows a score only (an average, with its decimals: 4.3 fills a third
 * of the fifth star) as an image said in words.
 *
 * @example
 * ```tsx
 * <Rating legend='How was the care?' name='score' required />
 * <Rating legend='Satisfaction' readOnly value={4.3} />
 *
 * <Field label='Care received' error={errors.score} required>
 *   <Rating name='score' value={score} onValueChange={setScore} />
 * </Field>
 * ```
 *
 * @returns rating
 */
export const Rating = ({
	className,
	defaultValue,
	disabled = false,
	error,
	hint,
	labels,
	legend,
	max = 5,
	name,
	onValueChange,
	readOnly = false,
	required,
	size = 'md',
	value,
	valueLabels,
}: RatingProps) => {
	const id = useId();
	const first = useRef<HTMLInputElement>(null);
	const group = useFieldGroup({ error, hint, legend, required });
	const { locale } = useLocale();
	const texts = { ...useTexts().rating, ...defined(labels) };
	const initial = defaultValue ?? null;
	const [current, setCurrent] = useControllableState<number | null>({
		defaultValue: initial,
		onChange: onValueChange,
		value,
	});
	const [hovered, setHovered] = useState<number | null>(null);
	const stars = Array.from(
		{ length: Math.max(1, Math.trunc(max)) },
		(_, index) => index + 1,
	);
	const nameOf = (score: number) =>
		valueLabels?.[score - 1] ??
		texts.value(formatNumber(score, locale), stars.length);

	// a reset form («Clear») brings back the value it started with
	useFormReset(first, () => setCurrent(initial));

	if (readOnly)
		return (
			<RatingImage
				className={className}
				label={current === null ? texts.empty : nameOf(current)}
				size={size}
				stars={stars}
				value={current}
			/>
		);

	const shown = hovered ?? current;

	return (
		<fieldset
			className={cx(styles.root, className)}
			data-size={size}
			data-value={shown ?? undefined}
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

			<div className={styles.stars} onMouseLeave={() => setHovered(null)}>
				{stars.map((star) => (
					<label
						className={styles.star}
						data-filled={
							(shown !== null && star <= shown) || undefined
						}
						key={star}
						onMouseEnter={() => {
							if (!disabled) setHovered(star);
						}}
					>
						<input
							aria-label={nameOf(star)}
							checked={current === star}
							className={styles.input}
							name={name ?? id}
							onChange={() => {
								// a choice (a press, an arrow) is what shows, not the star under a resting pointer
								setHovered(null);
								setCurrent(star);
							}}
							onClick={() => {
								// a press on the star chosen takes the score back; a required one stays
								if (current !== star || group.required) return;

								setHovered(null);
								setCurrent(null);
							}}
							ref={star === 1 ? first : undefined}
							required={group.required}
							type='radio'
							value={star}
						/>
						<Star />
					</label>
				))}
				{/* the radio chosen says its name; written here for the eyes alone */}
				<output aria-hidden className={styles.caption}>
					{shown === null ? '' : nameOf(shown)}
				</output>
			</div>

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

export interface RatingProps extends FieldGroupProps {
	className?: string;
	/** The value chosen at first, uncontrolled, and what a reset of its form puts back. */
	defaultValue?: number;
	disabled?: boolean;
	/** Replaces some of its texts (`empty`, `value`). */
	labels?: Partial<RatingLabels>;
	/** How many stars. */
	max?: number;
	/** The name the value is sent with. */
	name?: string;
	/** Shows a score only, decimals included; nothing to choose. */
	readOnly?: boolean;
	/** The size of the stars. */
	size?: 'lg' | 'md' | 'sm';
	/** The value chosen, controlled; `null` for none. */
	value?: number | null;
	/** The name of each value, from the first star («Very bad», …, «Very good»). */
	valueLabels?: readonly string[];
	/** Hears the value chosen; `null` when it is taken away (a press on the star chosen, a reset). */
	onValueChange?: (value: number | null) => void;
}
