import { IconTile } from '#libs/ui-core';
import { RouterLink } from '../../../../components/atoms/router-link/RouterLink.tsx';
import { CATALOG_FAMILIES } from '../../catalog.families.ts';
import { FamilySpecimen } from '../family-specimen/FamilySpecimen.tsx';
import styles from './FamilyMosaic.module.css';

/**
 * The families of the catalog as a mosaic: a specimen of each, its name, what it is
 * for and how many examples it has. The whole cell leads to the family.
 *
 * @returns family mosaic
 */
export const FamilyMosaic = () => (
	<ul aria-label='Families' className={styles.mosaic}>
		{CATALOG_FAMILIES.map(
			({ id, description, examples, icon, tile, title }) => (
				<li className={styles.cell} key={id}>
					<FamilySpecimen family={id} />
					<div className={styles.text}>
						<IconTile color={tile} icon={icon} size='md' />
						<div className={styles.words}>
							<div className={styles.head}>
								<h2 className={styles.title}>
									<RouterLink
										className={styles.link}
										href={`/ui/${id}`}
									>
										{title}
									</RouterLink>
								</h2>
								<span className={styles.count}>
									{examples.length} examples
								</span>
							</div>
							<p className={styles.description}>{description}</p>
						</div>
					</div>
				</li>
			),
		)}
	</ul>
);
