import { Button, Loading, Page, PageHeader, SectionNav } from '#libs/ui-core';
import { Suspense, useRef } from 'react';
import {
	CATALOG_FAMILIES,
	type CatalogFamily,
	exampleId,
} from '../../catalog.families.ts';
import { CatalogToolbar } from '../catalog-toolbar/CatalogToolbar.tsx';
import { useExampleAnchor } from './example-anchor.hook.ts';
import styles from './FamilyView.module.css';

/**
 * The examples with their index. Together, once the family has loaded: the index looks
 * for the examples when it mounts, and so does the address that names one.
 */
const FamilyExamples = ({ family }: FamilyProps) => {
	const index = useRef<HTMLElement>(null);

	useExampleAnchor(index);

	return (
		<div className={styles.body}>
			<SectionNav
				className={styles.index}
				items={family.examples.map((title) => ({
					id: exampleId(title),
					label: title,
				}))}
				label={`Examples of ${family.title}`}
				ref={index}
			/>
			<div className={styles.examples}>
				<family.Component />
			</div>
		</div>
	);
};

/** The families before and after this one, at the foot of its page. */
const FamilyPager = ({ family }: FamilyProps) => {
	const place = CATALOG_FAMILIES.findIndex(({ id }) => id === family.id);
	const previous = CATALOG_FAMILIES[place - 1];
	const next = CATALOG_FAMILIES[place + 1];

	return (
		<nav aria-label='Other families' className={styles.pager}>
			{previous && (
				<Button
					href={`/ui/${previous.id}`}
					icon='arrow-left'
					variant='outlined'
				>
					{previous.title}
				</Button>
			)}
			{next && (
				<Button
					className={styles.next}
					href={`/ui/${next.id}`}
					iconEnd='arrow-right'
					variant='outlined'
				>
					{next.title}
				</Button>
			)}
		</nav>
	);
};

/**
 * A family of the catalog: its examples down the page, an index that follows the
 * reading at their side, and the way to the next family.
 *
 * @returns family view
 */
export const FamilyView = ({ family, onSearch }: FamilyViewProps) => (
	<Page>
		<PageHeader
			actions={
				<Button icon='search' onClick={onSearch} variant='outlined'>
					Search
				</Button>
			}
			breadcrumb={[
				{ href: '/ui', label: 'UI catalog' },
				{ label: family.title },
			]}
			meta={family.description}
			title={family.title}
		/>
		<CatalogToolbar />

		{/* the loader says “Loading” in the language of the page */}
		<Suspense fallback={<Loading fill='page' />} key={family.id}>
			<FamilyExamples family={family} />
		</Suspense>

		<FamilyPager family={family} />
	</Page>
);

interface FamilyProps {
	family: CatalogFamily;
}

export interface FamilyViewProps extends FamilyProps {
	/** Opens the search of the catalog. */
	onSearch: () => void;
}
