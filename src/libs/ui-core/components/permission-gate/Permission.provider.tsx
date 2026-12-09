import { type PropsWithChildren } from 'react';
import { type Can, PermissionContext } from './permission.context.ts';

/**
 * Tells the kit what the signed-in person may do: `can` answers for each
 * permission the app names, from wherever the app keeps them (the roles of a
 * token, a store). The kit never knows the app's authentication.
 *
 * It only decides what is drawn. It is not security: the API must refuse what
 * the person may not do.
 *
 * @example
 * ```tsx
 * <PermissionProvider can={(permission) => user.permissions.includes(permission)}>
 *   <AppRouter />
 * </PermissionProvider>
 * ```
 *
 * @returns provider
 */
export const PermissionProvider = ({
	can,
	children,
}: PermissionProviderProps) => (
	<PermissionContext value={can}>{children}</PermissionContext>
);

export interface PermissionProviderProps extends PropsWithChildren {
	/** Whether the person has a permission. Called while rendering: keep it cheap and pure. */
	can: Can;
}
