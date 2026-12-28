import { useLocation, useNavigation } from '#libs/router';
import {
	AppShell,
	type AppShellSection,
	Badge,
	type CommandAction,
	CommandPalette,
	DropdownMenu,
	DropdownMenuItem,
	IconButton,
	IconTile,
	NavigationProgress,
	SettingsDialog,
	ShortcutsDialog,
	TutorialsDialog,
} from '#libs/ui-core';
import { type PropsWithChildren } from 'react';
import { identity } from '../../app.identity.ts';
import logoUrl from '../../assets/logo.svg';
import { useAppHelp } from './use-app-help.hook.ts';

/** The menu of the application: one section per group of pages. */
const MENU: readonly AppShellSection[] = [
	{
		title: 'Examples',
		items: [
			{ href: '/', icon: 'home', label: 'Home', tile: 'blue' },
			{
				href: '/detail',
				icon: 'document',
				label: 'Detail',
				tile: 'orange',
			},
		],
	},
	{
		title: 'UI kit',
		items: [
			{ href: '/ui', icon: 'list', label: 'UI catalog', tile: 'purple' },
		],
	},
];

/** The pages of the menu, as the search offers them. */
const PAGES: readonly CommandAction[] = MENU.flatMap(({ items, title }) =>
	items.map(({ href, icon = 'chevron-right', label, tile }) => ({
		id: href,
		group: title,
		href,
		icon,
		label,
		leading: tile && <IconTile color={tile} icon={icon} variant='soft' />,
	})),
);

/** The page of the menu an address is in: the one with the longest address that begins it. */
const pageOf = (pathname: string) =>
	PAGES.filter(
		({ href = '' }) =>
			pathname === href ||
			(href !== '/' && pathname.startsWith(`${href}/`)),
	).toSorted((a, b) => b.id.length - a.id.length)[0]?.label;

/** The mark of the application: its icon on a tile, or its logo while it declares none. */
const mark = (size: 'lg' | 'md') =>
	identity.icon ? (
		<IconTile color={identity.color} icon={identity.icon} size={size} />
	) : (
		<img alt='' src={logoUrl} />
	);

/**
 * App layout: the shell of the UI kit (menu, header and content) around every page, with the
 * application at the head of its menu (`app.identity.ts`), the name of the page, its environment and the settings of the person (theme, contrast,
 * motion, text size, language), which always end with «About». The help is what `app.help.ts`
 * declares, tutorials and shortcuts: with neither there is no «Help»; the search is there too. A thin bar runs along
 * the top while the next page or its data is on its way.
 *
 * @returns app layout
 */
export const AppLayout = ({ children }: AppLayoutProps) => {
	const { pathname } = useLocation();
	const navigation = useNavigation();
	const {
		about,
		hasMenuShortcuts,
		hasSearch,
		hasShortcuts,
		hasTutorials,
		open,
		opened,
		searchActions,
		shortcuts,
		toggle,
		tutorials,
	} = useAppHelp();

	return (
		<>
			<NavigationProgress active={navigation.state !== 'idle'} />
			<AppShell
				logo={mark('md')}
				menu={MENU}
				onSearch={hasSearch ? () => open('search') : undefined}
				page={pageOf(pathname)}
				pageKey={pathname}
				shortcuts={hasMenuShortcuts}
				subtitle={identity.area}
				title={import.meta.env.APP_NAME}
				utilities={
					<>
						<Badge dot tone='warning'>
							{import.meta.env.APP_ENV}
						</Badge>
						{(hasShortcuts || hasTutorials) && (
							<DropdownMenu
								align='end'
								icon='help'
								label='Help'
								variant='ghost'
							>
								{hasTutorials && (
									<DropdownMenuItem
										icon='training'
										onSelect={() => open('tutorials')}
									>
										Start a tutorial
									</DropdownMenuItem>
								)}
								{hasShortcuts && (
									<DropdownMenuItem
										icon='list'
										onSelect={() => open('shortcuts')}
									>
										Keyboard shortcuts
									</DropdownMenuItem>
								)}
							</DropdownMenu>
						)}
						<IconButton
							icon='settings'
							onClick={() => open('settings')}
						>
							Settings
						</IconButton>
					</>
				}
			>
				{children}
			</AppShell>

			<SettingsDialog
				about={{ ...about, mark: mark('lg') }}
				onOpenChange={toggle('settings')}
				open={opened === 'settings'}
			/>
			{hasSearch && (
				<CommandPalette
					actions={[...PAGES, ...searchActions]}
					onOpenChange={toggle('search')}
					open={opened === 'search'}
				/>
			)}
			{hasTutorials && (
				<TutorialsDialog
					{...tutorials}
					onOpenChange={toggle('tutorials')}
					open={opened === 'tutorials'}
				/>
			)}
			{hasShortcuts && (
				<ShortcutsDialog
					items={shortcuts}
					menu={hasMenuShortcuts ? MENU : undefined}
					onOpenChange={toggle('shortcuts')}
					open={opened === 'shortcuts'}
				/>
			)}
		</>
	);
};

export interface AppLayoutProps extends PropsWithChildren {}
