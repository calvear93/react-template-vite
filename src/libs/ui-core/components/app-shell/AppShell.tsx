import { type CSSProperties, type ReactNode, useId, useRef } from 'react';
import { type UiTexts } from '../../i18n/en.ts';
import { useTexts } from '../../i18n/texts.hook.ts';
import { type IconName } from '../../icon/icon.registry.ts';
import { Icon } from '../../icon/Icon.tsx';
import { Anchor } from '../../internal/anchor/Anchor.tsx';
import { cx } from '../../internal/cx.ts';
import { defined } from '../../internal/defined.ts';
import { isApplePlatform } from '../../internal/use-hotkeys.hook.ts';
import { Button } from '../button/Button.tsx';
import { IconTile, type IconTileColor } from '../icon-tile/IconTile.tsx';
import { Kbd } from '../kbd/Kbd.tsx';
import { Tooltip } from '../tooltip/Tooltip.tsx';
import { useAppShell } from './app-shell.hook.ts';
import { MENU_SHORTCUTS, useMenuShortcuts } from './menu-shortcuts.hook.ts';
import styles from './AppShell.module.css';

/**
 * A link of the menu. Folded to its icon it shows its name on hover and on focus:
 * the name it already has (its label is still there, unseen), so the hint is not
 * read again. With a shortcut it carries its number, seen while Alt is held.
 */
const ShellLink = ({
	isFolded,
	item,
	onFollow,
	shortcut,
}: {
	isFolded: boolean;
	item: AppShellItem;
	/** The digit pressed with Alt that follows it. */
	shortcut: number | undefined;
	onFollow: () => void;
}) => (
	<Tooltip
		className={styles.itemTip}
		content={item.label}
		describes={false}
		disabled={!isFolded}
		side='right'
	>
		<Anchor
			aria-current={item.current ? 'page' : undefined}
			aria-keyshortcuts={shortcut ? `Alt+${shortcut}` : undefined}
			className={cx(styles.item, item.tile && styles.tiled)}
			href={item.href}
			onClick={onFollow}
		>
			{item.tile ? (
				<IconTile
					color={item.tile}
					icon={item.icon ?? 'chevron-right'}
					variant='soft'
				/>
			) : (
				<Icon
					className={styles.itemIcon}
					name={item.icon ?? 'chevron-right'}
					size='sm'
				/>
			)}
			<span className={styles.itemLabel}>{item.label}</span>
			{shortcut && (
				<span aria-hidden className={styles.shortcut}>
					{shortcut}
				</span>
			)}
		</Anchor>
	</Tooltip>
);

/**
 * The frame of an application: the side bar, as tall as the window, with the app at its
 * head (its `logo`, a link to its home, and its name) over the menu by sections; the header
 * (the name of the `page`, the search when there is one, `utilities` at its end); and the
 * content, the only area that scrolls. The side bar folds to its icons (remembered per browser; each link
 * then shows its name on hover and on focus); below 900 px it becomes a panel over
 * the page, opened from the header: while it is open the rest of the page is
 * inert, and it closes on navigation, with Escape, with its own button or with a
 * press outside. The first Tab stop is a link that skips to the content.
 *
 * The links go through the link component of UiProvider: a router link marks the
 * current page by itself; `current` does it for a plain anchor. Give `pageKey`
 * (the path) so a new page starts at its top with the focus on its content.
 *
 * `onSearch` puts a search field at the center of the header (its icon alone on a narrow
 * screen): a button that opens the search of the app, a `CommandPalette`, whose keys
 * (Ctrl + K, ⌘ K) it shows. Without it there is none.
 *
 * `shortcuts` gives the first nine links a key: Alt + 1 to 9, also while the person
 * types; holding Alt shows the number of each one. They do nothing over a dialog or a
 * tour. `ShortcutsDialog` lists them.
 *
 * @example
 * ```tsx
 * <AppShell
 *   title='My application'
 *   logo={<img alt='' src={logo} />}
 *   subtitle='Area'
 *   page='Orders'
 *   onSearch={() => setIsSearching(true)}
 *   pageKey={pathname}
 *   menu={[{ title: 'Management', items: [{ href: '/orders', label: 'Orders', icon: 'list' }] }]}
 *   utilities={<UserMenu name={user.name}>…</UserMenu>}
 * >
 *   {children}
 * </AppShell>
 * ```
 *
 * @returns application shell
 */
export const AppShell = ({
	children,
	className,
	home = '/',
	labels,
	logo,
	menu,
	onSearch,
	page,
	pageKey,
	shortcuts = false,
	subtitle,
	title,
	utilities,
}: AppShellProps) => {
	const mainId = useId();
	const sidebarId = useId();
	const texts = { ...useTexts().appShell, ...defined(labels) };
	const main = useRef<HTMLElement>(null);
	const sidebar = useRef<HTMLElement>(null);
	const navigation = useRef<HTMLElement>(null);
	const menuButton = useRef<HTMLButtonElement>(null);
	const areNumbersShown = useMenuShortcuts(shortcuts, navigation);
	const links = menu.flatMap((section) => section.items);
	const shortcutOf = (item: AppShellItem) => {
		const place = links.indexOf(item) + 1;

		return shortcuts && place <= MENU_SHORTCUTS ? place : undefined;
	};
	const {
		closeMenu,
		isFolded,
		isMenuOpen,
		movesFrom,
		settle,
		toggleFold,
		toggleMenu,
	} = useAppShell({ main, menuButton, navigation, pageKey, sidebar });

	return (
		<div
			className={cx(styles.root, className)}
			data-folded={isFolded}
			data-menu-open={isMenuOpen}
			data-moving={movesFrom === undefined ? undefined : true}
			data-shortcuts={areNumbersShown || undefined}
			style={
				movesFrom === undefined
					? undefined
					: ({ '--ui-shell-from': `${movesFrom}px` } as CSSProperties)
			}
		>
			<a
				className={styles.skip}
				href={`#${mainId}`}
				inert={isMenuOpen}
				onClick={(event) => {
					// the focus goes to the content without touching the route
					event.preventDefault();
					main.current?.focus();
				}}
			>
				{texts.skip}
			</a>

			<aside className={styles.sidebar} id={sidebarId} ref={sidebar}>
				<div className={styles.sidebarHead}>
					{logo && (
						<Anchor
							aria-label={texts.home}
							className={styles.logo}
							href={home}
						>
							{logo}
						</Anchor>
					)}
					<div className={styles.title}>
						<span className={styles.app}>{title}</span>
						{subtitle && (
							<span className={styles.area}>{subtitle}</span>
						)}
					</div>
					<Button
						className={styles.closeButton}
						icon='close'
						iconOnly
						onClick={() => closeMenu(true)}
						size='sm'
						variant='ghost'
					>
						{texts.closeMenu}
					</Button>
				</div>

				<nav
					aria-label={texts.navigation}
					className={styles.navigation}
					// a part the tutorials of any app may light
					data-tour='side-menu'
					ref={navigation}
				>
					{menu.map((section) => (
						<div
							className={styles.section}
							key={section.title ?? section.items[0]?.href}
						>
							{section.title && (
								<h2 className={styles.sectionTitle}>
									{section.title}
								</h2>
							)}
							<ul className={styles.items}>
								{section.items.map((item) => (
									<li key={item.href}>
										<ShellLink
											isFolded={isFolded}
											item={item}
											onFollow={() => closeMenu()}
											shortcut={shortcutOf(item)}
										/>
									</li>
								))}
							</ul>
						</div>
					))}
				</nav>

				<div className={styles.foot}>
					<Tooltip
						content={isFolded ? texts.unfold : texts.fold}
						describes={false}
						side='right'
					>
						<button
							aria-expanded={!isFolded}
							aria-label={texts.sidebar}
							className={styles.fold}
							onClick={toggleFold}
							type='button'
						>
							<Icon name='panel-left' />
						</button>
					</Tooltip>
				</div>
			</aside>

			<header className={styles.header} inert={isMenuOpen}>
				<div className={styles.place}>
					<Button
						aria-controls={sidebarId}
						aria-expanded={isMenuOpen}
						className={styles.menuButton}
						icon='menu'
						iconOnly
						onClick={toggleMenu}
						ref={menuButton}
						size='sm'
						variant='ghost'
					>
						{texts.menu}
					</Button>
					{page && <span className={styles.page}>{page}</span>}
				</div>

				{onSearch && (
					<button
						aria-haspopup='dialog'
						aria-keyshortcuts={
							isApplePlatform() ? 'Meta+K' : 'Control+K'
						}
						aria-label={texts.search}
						className={styles.search}
						onClick={onSearch}
						type='button'
					>
						<Icon name='search' size='sm' />
						<span aria-hidden className={styles.searchText}>
							{texts.search}
						</span>
						<span aria-hidden className={styles.searchKeys}>
							<Kbd keys={['mod', 'K']} />
						</span>
					</button>
				)}

				<div className={styles.utilities}>{utilities}</div>
			</header>

			<div aria-hidden className={styles.veil} />

			<main
				className={styles.content}
				id={mainId}
				inert={isMenuOpen}
				onAnimationEnd={(event) => {
					// its own, not one of what it holds
					if (event.target === event.currentTarget) settle();
				}}
				ref={main}
				tabIndex={-1}
			>
				{children}
			</main>
		</div>
	);
};

/** A link of the menu of an AppShell. */
export interface AppShellItem {
	href: string;
	label: string;
	/** Marks the item as the current page, whatever the link component makes of the route. */
	current?: boolean;
	icon?: IconName;
	/** Puts its icon on a tile of that color. */
	tile?: IconTileColor;
}

/** A group of links of the menu of an AppShell, under its title when it has one. */
export interface AppShellSection {
	items: readonly AppShellItem[];
	title?: string;
}

export interface AppShellProps {
	/** The page. */
	children: ReactNode;
	/** The menu of the side bar, by sections. */
	menu: readonly AppShellSection[];
	/** The name of the application. */
	title: string;
	className?: string;
	/** Where the logo leads. */
	home?: string;
	labels?: Partial<UiTexts['appShell']>;
	/** The logo of the application (an image, an svg): a link to its home. */
	logo?: ReactNode;
	/** The name of the page shown, at the start of the header. */
	page?: string;
	/** What tells a page from the next (the path): a new one starts at its top. */
	pageKey?: string;
	/** Alt + 1 to 9 follow the first nine links of the menu. Default: off. */
	shortcuts?: boolean;
	/** The area the application belongs to, under its name. */
	subtitle?: string;
	/** The end of the header: the environment, the user and their menu. */
	utilities?: ReactNode;
	/** Opens the search of the app; without it the header has no search. */
	onSearch?: () => void;
}
