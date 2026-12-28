import { useParams } from '#libs/router';
import { Button, Kbd, Page } from '#libs/ui-core';
import { useState } from 'react';
import { CATALOG_FAMILIES } from './catalog.families.ts';
import { help } from '../../app.help.ts';
import { CatalogSearch } from './components/catalog-search/CatalogSearch.tsx';
import { CatalogToolbar } from './components/catalog-toolbar/CatalogToolbar.tsx';
import { FamilyMosaic } from './components/family-mosaic/FamilyMosaic.tsx';
import { FamilyView } from './components/family-view/FamilyView.tsx';
import styles from './UiCatalog.page.module.css';

const EXAMPLE_COUNT = CATALOG_FAMILIES.reduce(
	(total, { examples }) => total + examples.length,
	0,
);

/** The front of the catalog: the search, the appearance and the families. */
const Gallery = ({ onSearch }: { onSearch: () => void }) => (
	<Page>
		<div className={styles.hero}>
			<h1 className={styles.name}>UI catalog</h1>
			<p className={styles.lead}>
				{EXAMPLE_COUNT} live examples of #libs/ui-core, by what a person
				does with them.
			</p>
			<Button
				className={styles.search}
				icon='search'
				onClick={onSearch}
				size='lg'
				variant='outlined'
			>
				Search a component
				{!help.search && <Kbd keys={['mod', 'K']} />}
			</Button>
			<CatalogToolbar />
		</div>

		<FamilyMosaic />
	</Page>
);

/**
 * The live catalog of the UI kit (#libs/ui-core): a gallery of families and, in
 * `/ui/<family>`, the examples of one, in the language, the theme and the contrast
 * chosen in its toolbar. A sample: a project that does not want it deletes this folder,
 * its route in `app.routes.tsx` and its link in the menu of `App.layout.tsx`.
 *
 * @returns page
 */
export const UiCatalogPage = () => {
	const { family } = useParams();
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const current = CATALOG_FAMILIES.find(({ id }) => id === family);
	const openSearch = () => setIsSearchOpen(true);

	return (
		<>
			<title>
				{current ? `${current.title} · UI catalog` : 'UI catalog'}
			</title>

			{current ? (
				<FamilyView family={current} onSearch={openSearch} />
			) : (
				<Gallery onSearch={openSearch} />
			)}

			<CatalogSearch onOpenChange={setIsSearchOpen} open={isSearchOpen} />
		</>
	);
};

// lazy() route targets need a default export
export default UiCatalogPage;
