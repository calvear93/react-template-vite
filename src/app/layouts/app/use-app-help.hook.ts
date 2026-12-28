import { useLocation, useNavigate, useParams } from '#libs/router';
import { type SettingsAboutInfo, type TutorialsFile } from '#libs/ui-core';
import { useState } from 'react';
import { help } from '../../app.help.ts';

/** The base path of the application, without its last slash. */
const BASE = import.meta.env.BASE_URL.replace(/\/$/u, '');

/** The address shown, as the routes are written. Read from the browser: a tutorial may leave this layout. */
const addressShown = () =>
	`${location.pathname.slice(BASE.length) || '/'}${location.search}`;

const loadTutorials = async () => {
	const file = await help.tutorials?.();

	// src/__tests__/tutorials.test.ts checks the file against its schema
	return (file?.default ?? { tutorials: [] }) as TutorialsFile;
};

/** A page without the values of its address, which may name a person: `/people/:id`. */
const pagePattern = (
	pathname: string,
	params: Readonly<Record<string, string | undefined>>,
) => {
	const names = new Map(
		Object.entries(params).flatMap(([name, value = '']) =>
			value.split('/').map((part) => [part, `:${name}`] as const),
		),
	);

	return pathname
		.split('/')
		.map((part) => (part && names.get(decodeURIComponent(part))) || part)
		.join('/');
};

/** A window of the layout. */
export type AppWindow = 'search' | 'settings' | 'shortcuts' | 'tutorials';

/**
 * The windows of the layout, one open at a time, and what they show: what the
 * application says of itself, and the help it declares (`app.help.ts`).
 *
 * @returns the window open, what changes it, and the content of each one
 */
export const useAppHelp = () => {
	const { pathname } = useLocation();
	const params = useParams();
	const navigate = useNavigate();
	const [opened, setOpened] = useState<AppWindow>();
	const { search, shortcuts, tutorials } = help;

	return {
		hasMenuShortcuts: Boolean(shortcuts?.menu),
		hasSearch: Boolean(search),
		hasShortcuts: Boolean(shortcuts?.menu || shortcuts?.items?.length),
		hasTutorials: Boolean(tutorials),
		open: setOpened,
		opened,
		searchActions: search === true ? [] : (search?.actions ?? []),
		shortcuts: shortcuts?.items,
		about: {
			description: help.description,
			environment: import.meta.env.APP_ENV,
			name: import.meta.env.APP_NAME,
			page: pagePattern(pathname, params),
			publishedAt: import.meta.env.APP_BUILD_DATE,
			version: import.meta.env.APP_VERSION,
		} satisfies SettingsAboutInfo,
		tutorials: {
			current: addressShown,
			load: loadTutorials,
			// the applications of a site share the storage of the browser
			storageKey: `ui.tutorials:${BASE || '/'}`,
			go: (route: string) => navigate(route),
		},
		/** The `onOpenChange` of a window. */
		toggle: (window: AppWindow) => (isOpen: boolean) =>
			setOpened(isOpen ? window : undefined),
	};
};
