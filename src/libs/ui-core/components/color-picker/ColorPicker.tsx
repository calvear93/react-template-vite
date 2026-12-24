import {
	type ComponentProps,
	type CSSProperties,
	type KeyboardEvent,
	type PointerEvent,
	useId,
	useState,
} from 'react';
import { useTexts } from '../../i18n/texts.hook.ts';
import { clamp } from '../../internal/clamp.ts';
import { cx } from '../../internal/cx.ts';
import { Button } from '../button/Button.tsx';
import { Input } from '../input/Input.tsx';
import {
	type HexColor,
	hexToHsv,
	type Hsv,
	hsvToHex,
	parseHex,
} from './color-picker.model.ts';
import styles from './ColorPicker.module.css';

export { type HexColor, parseHex } from './color-picker.model.ts';

/** What a form takes as a code, as `parseHex` reads it. */
const CODE = String.raw`\s*#?([0-9a-fA-F]{3}){1,2}\s*`;

const STEP = 0.02;
const LONG_STEP = 0.1;

/** What a key moves the colour by: its saturation and its value. */
const MOVES: Readonly<Record<string, readonly [s: number, v: number]>> = {
	ArrowDown: [0, -1],
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, 1],
};

/** The eye dropper of the browser, where there is one. */
interface EyeDropper {
	open: () => Promise<{ sRGBHex: string }>;
}

const newEyeDropper = () => {
	const Dropper = (globalThis as { EyeDropper?: new () => EyeDropper })
		.EyeDropper;

	return Dropper && new Dropper();
};

const percent = (share: number) => `${Math.round(share * 100)}%`;

/**
 * Any colour, chosen by eye: an area of how strong and how bright it is, a bar of hues,
 * its code, and colours at hand to start from. With the keyboard, the arrows move in the
 * area (with Shift, further). Every change is told as it happens, as `#rrggbb`.
 *
 * @example
 * ```tsx
 * <ColorPicker aria-label='Color' onValueChange={setColor} swatches={BRAND} value={color} />
 * ```
 *
 * @returns colour picker
 */
export const ColorPicker = ({
	className,
	onValueChange,
	recent = [],
	swatches = [],
	value,
	...props
}: ColorPickerProps) => {
	const texts = useTexts().colorPicker;
	// kept apart from `value`: a grey has no hue, and the bar must not jump to red
	const [color, setColor] = useState<Hsv>(() => hexToHsv(value));
	const [text, setText] = useState<string>(value);
	const [known, setKnown] = useState(value);

	const hintId = useId();
	const isInvalid = !parseHex(text);

	// a colour that comes from outside
	if (value !== known) {
		setKnown(value);
		setColor(hexToHsv(value));
		setText(value);
	}

	const tell = (hex: HexColor) => {
		setKnown(hex);
		setText(hex);
		if (hex !== value) onValueChange(hex);
	};

	const choose = (next: Hsv) => {
		setColor(next);
		tell(hsvToHex(next));
	};

	const take = (hex: HexColor) => {
		setColor(hexToHsv(hex));
		tell(hex);
	};

	const point = (event: PointerEvent<HTMLDivElement>) => {
		const box = event.currentTarget.getBoundingClientRect();

		choose({
			...color,
			s: clamp((event.clientX - box.left) / box.width, 0, 1),
			v: 1 - clamp((event.clientY - box.top) / box.height, 0, 1),
		});
	};

	const move = (event: KeyboardEvent) => {
		const by = MOVES[event.key];

		if (!by) return;

		event.preventDefault();

		const step = event.shiftKey ? LONG_STEP : STEP;

		choose({
			...color,
			s: clamp(color.s + by[0] * step, 0, 1),
			v: clamp(color.v + by[1] * step, 0, 1),
		});
	};

	const drop = async () => {
		try {
			const picked = await newEyeDropper()?.open();
			const hex = picked && parseHex(picked.sRGBHex);

			if (hex) take(hex);
		} catch {
			// the person left it without choosing
		}
	};

	const swatch = (hex: HexColor) => (
		<button
			aria-label={hex}
			aria-pressed={hex === value}
			className={styles.swatch}
			key={hex}
			onClick={() => take(hex)}
			style={{ '--ui-swatch': hex } as CSSProperties}
			type='button'
		/>
	);

	return (
		<div
			role='group'
			{...props}
			className={cx(styles.root, className)}
			style={
				{
					'--ui-picker-color': value,
					'--ui-picker-hue': hsvToHex({ h: color.h, s: 1, v: 1 }),
				} as CSSProperties
			}
		>
			<div
				aria-label={texts.area}
				aria-valuemax={100}
				aria-valuemin={0}
				aria-valuenow={Math.round(color.s * 100)}
				aria-valuetext={texts.point(percent(color.s), percent(color.v))}
				className={styles.area}
				onKeyDown={move}
				onPointerDown={(event) => {
					event.currentTarget.setPointerCapture(event.pointerId);
					point(event);
				}}
				onPointerMove={(event) => {
					if (event.currentTarget.hasPointerCapture(event.pointerId))
						point(event);
				}}
				role='slider'
				tabIndex={0}
			>
				<span
					className={styles.thumb}
					style={{
						insetBlockStart: percent(1 - color.v),
						insetInlineStart: percent(color.s),
					}}
				/>
			</div>
			<input
				aria-label={texts.hue}
				className={styles.hue}
				max={359}
				min={0}
				onChange={(event) =>
					choose({ ...color, h: Number(event.target.value) })
				}
				type='range'
				value={Math.round(color.h)}
			/>
			<div className={styles.row}>
				<span className={styles.sample} />
				<Input
					aria-describedby={isInvalid ? hintId : undefined}
					aria-invalid={isInvalid || undefined}
					aria-label={texts.code}
					onChange={(event) => {
						const hex = parseHex(event.target.value);

						if (hex) take(hex);
						// what is typed stays as it is typed
						setText(event.target.value);
					}}
					pattern={CODE}
					required
					size='sm'
					spellCheck={false}
					value={text}
				/>
				{'EyeDropper' in globalThis && (
					<Button
						icon='pipette'
						iconOnly
						onClick={() => void drop()}
						size='sm'
						variant='ghost'
					>
						{texts.eyeDropper}
					</Button>
				)}
			</div>
			{isInvalid && (
				<p className={styles.invalid} id={hintId}>
					{texts.invalid}
				</p>
			)}
			{swatches.length > 0 && (
				<div
					aria-label={texts.swatches}
					className={styles.swatches}
					role='group'
				>
					{swatches.map(swatch)}
				</div>
			)}
			{recent.length > 0 && (
				<div
					aria-label={texts.recent}
					className={styles.swatches}
					role='group'
				>
					{recent.map(swatch)}
				</div>
			)}
		</div>
	);
};

export interface ColorPickerProps extends Omit<
	ComponentProps<'div'>,
	'children' | 'defaultValue' | 'onChange' | 'style'
> {
	/** The colour, as `#rrggbb`. */
	value: HexColor;
	/** The colours used last, offered under the others. */
	recent?: readonly HexColor[];
	/** Colours to start from. */
	swatches?: readonly HexColor[];
	/** Told each change, as it happens. */
	onValueChange: (value: HexColor) => void;
}
