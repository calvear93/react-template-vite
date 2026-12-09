import { type CSSProperties } from 'react';
import { edgeOf, shareOf, type SliderMark } from './slider.model.ts';
import styles from './Slider.module.css';

/**
 * The values named under the track of a Slider, each at its place on the scale.
 * They are for the eyes: the value of the slider is what assistive technology says.
 *
 * @returns marks of a slider
 */
export const SliderMarks = ({
	formatValue,
	marks,
	max,
	min,
}: SliderMarksProps) => (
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
					{mark.label ?? formatValue(mark.value)}
				</span>
			);
		})}
	</div>
);

export interface SliderMarksProps {
	marks: readonly SliderMark[];
	max: number;
	min: number;
	formatValue: (value: number) => string;
}
