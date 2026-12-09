import { type CSSProperties, useRef } from 'react';
import { useLocale } from '../../format/locale.hook.ts';
import { formatNumber } from '../../format/number.ts';
import { cx } from '../../internal/cx.ts';
import { useFieldControl } from '../../internal/field/use-field-control.hook.ts';
import { mergeRefs } from '../../internal/merge-refs.ts';
import { useControllableState } from '../../internal/use-controllable-state.hook.ts';
import { useFormReset } from '../../internal/use-form-reset.hook.ts';
import { shareOf } from './slider.model.ts';
import { type SliderProps, type SliderSingleProps } from './slider.types.ts';
import { SliderMarks } from './SliderMarks.tsx';
import { SliderRange } from './SliderRange.tsx';
import styles from './Slider.module.css';

export { type SliderMark, type SliderRangeValue } from './slider.model.ts';
export type { SliderProps } from './slider.types.ts';

const SliderSingle = ({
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
	size = 'md',
	step = 1,
	value,
	...props
}: Omit<SliderSingleProps, 'range'>) => {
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
			data-size={size}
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
					<SliderMarks
						formatValue={write}
						marks={marks}
						max={max}
						min={min}
					/>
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
 * `range` gives it two thumbs, for a range of the scale (an age from 18 to 65): its
 * value is `[start, end]`, each thumb a native range input of its own («From»,
 * «To», in `labels`) that never crosses the other (`minDistance` keeps them
 * apart), the track filled between them. Its form gets the ends under `startName`
 * and `endName`; it starts with the whole scale. Inside a Field its label names the
 * pair.
 *
 * @example
 * ```tsx
 * <Field label='Pain (VAS)'>
 *   <Slider name='pain' max={10} marks={[{ value: 0, label: 'No pain' }, { value: 10, label: 'Worst' }]} showValue />
 * </Field>
 *
 * <Field label='Age range'>
 *   <Slider range startName='ageFrom' endName='ageTo' max={90} defaultValue={[18, 65]} showValue />
 * </Field>
 * ```
 *
 * @returns slider
 */
export const Slider = (props: SliderProps) => {
	if (props.range) {
		const { range: _range, ...rest } = props;

		return <SliderRange {...rest} />;
	}

	const { range: _range, ...rest } = props;

	return <SliderSingle {...rest} />;
};
