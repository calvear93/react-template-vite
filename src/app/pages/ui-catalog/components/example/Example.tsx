import { type PropsWithChildren, type ReactNode, useId } from 'react';
import { exampleId } from '../../catalog.families.ts';
import styles from './Example.module.css';

/**
 * An example of the catalog: its title, a note on when to use it and the live
 * components, straight on the page. Its id comes from the title: the index of the
 * family and the search lead to it.
 *
 * @returns example
 */
export const Example = ({
	children,
	layout = 'row',
	note,
	title,
}: ExampleProps) => {
	const titleId = useId();

	return (
		<section
			aria-labelledby={titleId}
			className={styles.example}
			id={exampleId(title)}
		>
			<header className={styles.header}>
				<h2 className={styles.title} id={titleId}>
					{title}
				</h2>
				{note && <p className={styles.note}>{note}</p>}
			</header>

			<div className={`${styles.stage}  ${styles[layout]}`}>
				{children}
			</div>
		</section>
	);
};

export interface ExampleProps extends PropsWithChildren {
	title: string;
	/** How the examples lay out: side by side (wrapping), stacked, in a grid of small cells or in columns of fields. */
	layout?: 'columns' | 'grid' | 'row' | 'stack';
	note?: ReactNode;
}
