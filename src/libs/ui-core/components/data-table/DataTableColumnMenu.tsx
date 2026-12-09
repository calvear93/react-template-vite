import { type ReactNode } from 'react';
import { Checkbox } from '../checkbox/Checkbox.tsx';
import { Popover } from '../popover/Popover.tsx';
import { SegmentedControl } from '../segmented-control/SegmentedControl.tsx';
import { type DataTableDensity, nodeText } from './data-table.model.ts';
import styles from './DataTable.module.css';

/**
 * The menu of a DataTable's toolbar: the columns to show (a checkbox each, the
 * last one in sight cannot be hidden) and the density. A panel of checkboxes
 * hanging from its button (a Popover), not a menu: each one is a native checkbox,
 * with its own role and keys.
 *
 * @returns column menu
 */
export const DataTableColumnMenu = ({
	columns,
	density,
	hidden,
	labels,
	onDensityChange,
	onHiddenChange,
}: DataTableColumnMenuProps) => {
	const shown = columns.filter((column) => !hidden.includes(column.id));

	return (
		<Popover
			align='end'
			className={styles.tools}
			icon='settings'
			label={labels.columns}
		>
			<div className={styles.menu}>
				<fieldset className={styles.choices}>
					<legend className={styles.legend}>{labels.columns}</legend>
					{columns
						.filter((column) => column.hideable !== false)
						.map((column) => {
							const isShown = shown.includes(column);

							return (
								<Checkbox
									checked={isShown}
									className={styles.choice}
									// one column stays, at least
									disabled={isShown && shown.length === 1}
									key={column.id}
									onChange={(event) =>
										onHiddenChange(
											event.target.checked
												? hidden.filter(
														(id) =>
															id !== column.id,
													)
												: [...hidden, column.id],
										)
									}
									size='sm'
								>
									{nodeText(column.header) || column.id}
								</Checkbox>
							);
						})}
				</fieldset>

				{/* the legend of the control is for assistive technology: this one is in sight */}
				<span aria-hidden className={styles.legend}>
					{labels.density}
				</span>
				<SegmentedControl
					legend={labels.density}
					onValueChange={onDensityChange}
					options={[
						{ label: labels.comfortable, value: 'comfortable' },
						{ label: labels.compact, value: 'compact' },
					]}
					size='sm'
					value={density}
				/>
			</div>
		</Popover>
	);
};

export interface DataTableColumnMenuProps {
	columns: readonly { id: string; header: ReactNode; hideable?: boolean }[];
	density: DataTableDensity;
	/** The ids of the hidden columns. */
	hidden: readonly string[];
	labels: {
		columns: string;
		comfortable: string;
		compact: string;
		density: string;
	};
	onDensityChange: (density: DataTableDensity) => void;
	onHiddenChange: (hidden: readonly string[]) => void;
}
