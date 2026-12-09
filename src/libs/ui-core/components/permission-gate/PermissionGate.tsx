import { type ReactNode } from 'react';
import { usePermission } from './permission.hook.ts';

/**
 * Draws its children only for who has the permission: one (`permission`), at
 * least one of several (`anyOf`) or all of several (`allOf`). Otherwise it draws
 * nothing, or the `fallback`. The answer comes from the `can` of
 * PermissionProvider.
 *
 * It hides UI and nothing else. It is not security: the code of what is hidden
 * is still in the browser and the request can be made by hand, so the API must
 * check the permission on every call.
 *
 * @example
 * ```tsx
 * <PermissionGate permission='orders.delete'>
 *   <Button variant='danger'>Eliminar</Button>
 * </PermissionGate>
 *
 * <PermissionGate anyOf={['claims.approve', 'claims.reject']} fallback={<InfoNote>Solo lectura</InfoNote>}>
 *   <ReviewActions />
 * </PermissionGate>
 * ```
 *
 * @throws {UiContextException} outside of PermissionProvider
 *
 * @returns its children, the fallback or nothing
 */
export const PermissionGate = ({
	allOf,
	anyOf,
	children,
	fallback = null,
	permission,
}: PermissionGateProps) => {
	const isAllowed = usePermission(
		permission ?? anyOf ?? allOf ?? [],
		anyOf ? 'any' : 'all',
	);

	return isAllowed ? children : fallback;
};

interface GateContent {
	/** What only who has the permission sees. */
	children?: ReactNode;
	/** What everyone else sees in its place. Default: nothing. */
	fallback?: ReactNode;
}

/** One way to ask at a time: a permission, any of several, or all of several. */
export type PermissionGateProps = GateContent &
	(
		| { allOf: readonly string[]; anyOf?: never; permission?: never }
		| { anyOf: readonly string[]; allOf?: never; permission?: never }
		| { permission: string; allOf?: never; anyOf?: never }
	);
