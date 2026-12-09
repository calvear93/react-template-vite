import { use } from 'react';
import { UiContextException } from '../../exceptions/ui-context.exception.ts';
import { PermissionContext } from './permission.context.ts';

/**
 * Whether the person has a permission, as the `can` of PermissionProvider says.
 * With several, whether they have all of them (`'all'`, the default) or at least
 * one (`'any'`).
 *
 * It only decides what is drawn. It is not security: whoever opens the console
 * can draw it again, so the API must refuse what the person may not do.
 *
 * @example
 * ```tsx
 * const canEdit = usePermission('orders.edit');
 * const canReview = usePermission(['claims.approve', 'claims.reject'], 'any');
 *
 * <Button disabled={!canEdit}>Editar</Button>
 * ```
 *
 * @param permission - the permission, or several
 * @param match - with several: `'all'` of them, or `'any'`
 *
 * @throws {UiContextException} outside of PermissionProvider
 *
 * @returns whether the person has it
 */
export const usePermission = (
	permission: string | readonly string[],
	match: 'all' | 'any' = 'all',
) => {
	const can = use(PermissionContext);

	if (!can) throw new UiContextException('PermissionProvider');

	if (typeof permission === 'string') return can(permission);

	return match === 'any' ? permission.some(can) : permission.every(can);
};
