import { createRouter } from '#libs/router';
import { Loading } from '#libs/ui-core';
import { routes } from './app.routes.tsx';

// creates a router
const Router = createRouter({
	loading: <Loading fill='screen' size='lg' />,
	options: { basename: import.meta.env.BASE_URL },
	routes: routes.app,
});

/**
 * Application routing handler.
 *
 * Here you can define logic
 * for authorization or redirection .
 *
 * @returns application router
 */
export const AppRouter = () => {
	return <Router />;
};
