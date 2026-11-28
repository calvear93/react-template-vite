import { type ComponentProps, type CSSProperties, useRef } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { cx } from '../../internal/cx.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import styles from './Slider.module.css';

/** A value of a Slider with its name under the track; without `label`, the value written. */
export interface SliderMark {
	value: number;
	label?: string;
}

/** Where a value sits between the ends of the track, from 0 to 1. */
const shareOf = (value: number, min: number, max: number) =>
	max > min ? (Math.min(Math.max(value, min), max) - min) / (max - min) : 0;

/** Which end of the track a mark is at, so its name does not go past it. */
const edgeOf = (share: number) => {
	if (share <= 0) return 'start';
	if (share >= 1) return 'end';

	return 'middle';
};

/**
 * A value on a scale, moved with the pointer or the keys: the pain of a patient (EVA 0
 * to 10), a score, a share. The native range input, drawn by the kit: the part of the
 * track up to the value filled, `marks` named under it. `formatValue` writes the value
 * (as a number of the locale by default): it is what assistive technology says, and
 * what `showValue` shows at its end.
 *
 * Starts at `min` when it has no value. Inside a Field it takes its label and hint; its
 * form gets the value under `name`. For an exact figure, a `NumberInput`.
 *
 * @example
 * ```tsx
 * <Field label='Pain (VAS)'>
 *   <Slider name='pain' max={10} marks={[{ value: 0, label: 'No pain' }, { value: 10, label: 'Worst' }]} showValue />
 * </Field>
 * ```
 *
 * @returns slider
 */
export const Slider = ({
	className,
	defaultValue,
	formatValue,
	marks,
	max = 100,
	min = 0,
	onChange,
	onValueChange,
	ref,
	showValue = false,
	step = 1,
	value,
	...props
}: SliderProps) => {
	const { locale } = useLocale();
	const write =
		formatValue ?? ((value: number) => formatNumber(value, locale));
	const input = useRef<HTMLInputElement>(null);
	const first = defaultValue ?? min;
	const [current, setCurrent] = useControllableState({
		defaultValue: first,
		onChange: onValueChange,
		value,
	});
	const field = useFieldControl(props);
	const written = write(current);

	// a reset form puts the slider back to its first value
	useFormReset(input, () => setCurrent(first));

	return (
		<div
			className={cx(styles.root, className)}
			style={
				{
					'--ui-slider-share': shareOf(current, min, max),
				} as CSSProperties
			}
		>
			<div className={styles.scale}>
				<input
					{...field}
					aria-valuetext={written}
					className={styles.input}
					max={max}
					min={min}
					onChange={(event) => {
						setCurrent(Number(event.target.value));
						onChange?.(event);
					}}
					ref={mergeRefs(input, ref)}
					step={step}
					type='range'
					value={current}
				/>
				{marks && marks.length > 0 && (
					<div className={styles.marks}>
						{marks.map((mark) => {
							const share = shareOf(mark.value, min, max);

							return (
								<span
									aria-hidden
									className={styles.mark}
									data-edge={edgeOf(share)}
									key={mark.value}
									style={
										{
											'--ui-slider-at': share,
										} as CSSProperties
									}
								>
									{mark.label ?? write(mark.value)}
								</span>
							);
						})}
					</div>
				)}
			</div>
			{showValue && (
				<span aria-hidden className={styles.value}>
					{written}
				</span>
			)}
		</div>
	);
};

export interface SliderProps extends Omit<
	ComponentProps<'input'>,
	'defaultValue' | 'max' | 'min' | 'step' | 'type' | 'value'
> {
	/** The value it starts with, and goes back to when its form is reset; `min` by default. */
	defaultValue?: number;
	/** Values named under the track. */
	marks?: readonly SliderMark[];
	/** The end of the scale (100 by default). */
	max?: number;
	/** The start of the scale (0 by default). */
	min?: number;
	/** Shows the value, written, at the end of the track. */
	showValue?: boolean;
	/** What a key moves it by (1 by default). */
	step?: number;
	/** The value. Makes it controlled. */
	value?: number;
	/** Writes a value: said by assistive technology, shown by `showValue` and the marks without a label. */
	formatValue?: (value: number) => string;
	/** The value chosen. */
	onValueChange?: (value: number) => void;
}
