import { type ReactNode, useId, useRef, useState } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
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

/**
 * A score of a few stars: how the attention was, how useful a page. Native radios
 * in a fieldset named by its `legend`, drawn as stars: a press or the arrows
 * choose, the stars up to the one under the pointer show what a press would give,
 * and the name of the value chosen is written beside them. `valueLabels` names each
 * value («Muy malo» … «Muy bueno»); otherwise each is «n de max».
 *
 * `readOnly` shows a score only (an average, with its decimals: 4,3 fills a third
 * of the fifth star) as an image said in words. `name` sends the value with its
 * form; `required` asks for one.
 *
 * @example
 * ```tsx
 * <Rating legend='¿Cómo fue la atención?' name='score' required />
 * <Rating legend='Satisfacción' readOnly value={4.3} />
 * ```
 *
 * @returns rating
 */
export const Rating = ({
	className,
	defaultValue,
	disabled = false,
	labels,
	legend,
	max = 5,
	name,
	onValueChange,
	readOnly = false,
	required = false,
	value,
	valueLabels,
}: RatingProps) => {
	const id = useId();
	const first = useRef<HTMLInputElement>(null);
	const { locale } = useLocale();
	const texts = { ...useTexts().rating, ...defined(labels) };
	const [current, setCurrent] = useControllableState<number | null>({
		defaultValue: defaultValue ?? null,
		value,
		onChange: (next) => {
			if (next !== null) onValueChange?.(next);
		},
	});
	const [hovered, setHovered] = useState<number | null>(null);
	const stars = Array.from(
		{ length: Math.max(1, Math.trunc(max)) },
		(_, index) => index + 1,
	);
	const nameOf = (score: number) =>
		valueLabels?.[score - 1] ??
		texts.value(formatNumber(score, locale), stars.length);

	// a reset form («Limpiar») brings back the value it started with
	useFormReset(first, () => setCurrent(defaultValue ?? null));

	if (readOnly) {
		const score = current ?? 0;

		return (
			<span
				aria-label={current === null ? texts.empty : nameOf(current)}
				className={cx(styles.root, styles.readOnly, className)}
				data-value={current ?? undefined}
				role='img'
			>
				{stars.map((star) => (
					<span className={styles.star} key={star}>
						<Star />
						<span
							className={styles.share}
							style={{
								inlineSize: `${Math.min(Math.max(score - star + 1, 0), 1) * 100}%`,
							}}
						>
							<Star className={styles.filled} />
						</span>
					</span>
				))}
			</span>
		);
	}

	const shown = hovered ?? current;

	return (
		<fieldset
			className={cx(styles.root, className)}
			data-value={shown ?? undefined}
			disabled={disabled}
		>
			<legend className={styles.legend}>
				{legend}
				{required && (
					<span aria-hidden className={styles.mark}>
						*
					</span>
				)}
			</legend>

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
							ref={star === 1 ? first : undefined}
							required={required}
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
		</fieldset>
	);
};

export interface RatingProps {
	className?: string;
	/** The value chosen at first, uncontrolled. */
	defaultValue?: number;
	disabled?: boolean;
	/** Replaces some of its texts (`empty`, `value`). */
	labels?: Partial<RatingLabels>;
	/** What is scored: the name of the group (a read-only rating needs none). */
	legend?: ReactNode;
	/** How many stars. */
	max?: number;
	/** The name the value is sent with. */
	name?: string;
	/** Shows a score only, decimals included; nothing to choose. */
	readOnly?: boolean;
	required?: boolean;
	/** The value chosen, controlled; `null` for none. */
	value?: number | null;
	/** The name of each value, from the first star («Muy malo», …, «Muy bueno»). */
	valueLabels?: readonly string[];
	/** Hears the value chosen. */
	onValueChange?: (value: number) => void;
}
