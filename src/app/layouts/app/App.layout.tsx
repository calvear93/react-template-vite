import { useLocation, useNavigation } from '#libs/router';
import {
	AppShell,
	type AppShellSection,
	Badge,
	Button,
	DropdownMenu,
	DropdownMenuItem,
	NavigationProgress,
	SettingsDialog,
	ShortcutsDialog,
	TutorialsDialog,
} from '#libs/ui-core';
import { type PropsWithChildren } from 'react';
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

/**
 * App layout: the shell of the UI kit (header, menu and content) around every page, with the
 * name of the application, its environment and the settings of the person (theme, contrast,
 * motion, text size, language), which always end with «About». The help is what `app.help.ts`
 * declares, tutorials and shortcuts: with neither there is no «Help». A thin bar runs along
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
		hasShortcuts,
		hasTutorials,
		open,
		opened,
		shortcuts,
		toggle,
		tutorials,
	} = useAppHelp();

	return (
		<>
			<NavigationProgress active={navigation.state !== 'idle'} />
			<AppShell
				logo={<img alt='' src={logoUrl} />}
				menu={MENU}
				pageKey={pathname}
				shortcuts={hasMenuShortcuts}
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
						<Button
							icon='settings'
							iconOnly
							onClick={() => open('settings')}
							size='sm'
							variant='ghost'
						>
							Settings
						</Button>
					</>
				}
			>
				{children}
			</AppShell>

			<SettingsDialog
				about={{ ...about, mark: <img alt='' src={logoUrl} /> }}
				onOpenChange={toggle('settings')}
				open={opened === 'settings'}
			/>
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
