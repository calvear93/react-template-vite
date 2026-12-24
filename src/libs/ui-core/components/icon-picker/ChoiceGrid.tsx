import { type KeyboardEvent, type ReactNode, useRef } from 'react';
import styles from './IconPicker.module.css';

/** What a key moves by: along the row, or to the row above or under. */
const MOVES: Readonly<Record<string, readonly [along: number, rows: number]>> =
	{
		ArrowDown: [0, 1],
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, -1],
	};

/**
 * Many small drawings to choose one of. It is one stop of the Tab key: the arrows
 * move from one to another, by row and by column (the grid fits its width, so how
 * many go to a row is measured), Home and End to the ends.
 *
 * @returns choice grid
 */
export const ChoiceGrid = <T extends string>({
	choices,
	label,
	onChoose,
	value,
}: ChoiceGridProps<T>) => {
	const grid = useRef<HTMLDivElement>(null);
	const chosen = choices.findIndex(({ id }) => id === value);

	const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
		const buttons = [
			...(grid.current?.querySelectorAll<HTMLElement>('button') ?? []),
		];
		const move = MOVES[event.key];
		let next: HTMLElement | undefined;

		if (event.key === 'Home') next = buttons[0];
		else if (event.key === 'End') next = buttons.at(-1);
		else if (move) {
			const top = buttons[0]?.offsetTop;
			const columns = buttons.filter(
				(button) => button.offsetTop === top,
			).length;

			next =
				buttons[
					buttons.indexOf(event.currentTarget) +
						move[0] +
						move[1] * columns
				];
		} else return;

		event.preventDefault();
		next?.focus();
	};

	return (
		<div aria-label={label} className={styles.grid} ref={grid} role='group'>
			{choices.map(({ id, drawing, label: name }, index) => (
				<button
					aria-label={name}
					aria-pressed={id === value}
					className={styles.choice}
					data-id={id}
					key={id}
					onClick={() => onChoose(id)}
					onKeyDown={handleKeyDown}
					tabIndex={index === Math.max(chosen, 0) ? 0 : -1}
					title={name}
					type='button'
				>
					{drawing}
				</button>
			))}
		</div>
	);
};

export interface ChoiceGridProps<T extends string> {
	choices: ReadonlyArray<{ id: T; drawing: ReactNode; label: string }>;
	/** The name of the group. */
	label: string;
	/** The one chosen; none when no choice has it. */
	value: string;
	onChoose: (id: T) => void;
}
