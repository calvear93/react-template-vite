import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { type PropsWithChildren } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { UiContextException } from '../../exceptions/ui-context.exception.ts';
import { usePermission } from './permission.hook.ts';
import { PermissionProvider } from './Permission.provider.tsx';
import { PermissionGate, type PermissionGateProps } from './PermissionGate.tsx';

const READ = 'orders.read';
const EDIT = 'orders.edit';
const DELETE = 'orders.delete';
const CONTENT = 'Editar pedido';
const GRANTED = new Set([EDIT, READ]);
const can = (permission: string) => GRANTED.has(permission);

const Provider = ({ children }: PropsWithChildren) => (
	<PermissionProvider can={can}>{children}</PermissionProvider>
);

const renderGate = (props: PermissionGateProps) =>
	render(<PermissionGate {...props}>{CONTENT}</PermissionGate>, {
		wrapper: Provider,
	});

describe(PermissionGate, () => {
	// hooks
	afterEach(cleanup);

	// tests
	test('draws its children for who has the permission', () => {
		renderGate({ permission: EDIT });

		expect(screen.getByText(CONTENT)).toBeInTheDocument();
	});

	test('draws nothing for who does not have it', () => {
		const { container } = renderGate({ permission: DELETE });

		expect(container).toBeEmptyDOMElement();
	});

	test('draws the fallback in its place when there is one', () => {
		renderGate({ fallback: 'Solo lectura', permission: DELETE });

		expect(screen.getByText('Solo lectura')).toBeInTheDocument();
		expect(screen.queryByText(CONTENT)).not.toBeInTheDocument();
	});

	test.each([
		[[DELETE, EDIT], true],
		[[DELETE, 'users.edit'], false],
		[[], false],
	])('with anyOf %j, one is enough: %s', (anyOf, isShown) => {
		renderGate({ anyOf });

		expect(screen.queryByText(CONTENT) !== null).toBe(isShown);
	});

	test.each([
		[[READ, EDIT], true],
		[[READ, DELETE], false],
	])('with allOf %j, every one is needed: %s', (allOf, isShown) => {
		renderGate({ allOf });

		expect(screen.queryByText(CONTENT) !== null).toBe(isShown);
	});

	test('follows the answer of the app when it changes', () => {
		const { rerender } = render(
			<PermissionProvider can={() => false}>
				<PermissionGate permission={EDIT}>Editar</PermissionGate>
			</PermissionProvider>,
		);

		expect(screen.queryByText('Editar')).not.toBeInTheDocument();

		rerender(
			<PermissionProvider can={() => true}>
				<PermissionGate permission={EDIT}>Editar</PermissionGate>
			</PermissionProvider>,
		);

		expect(screen.getByText('Editar')).toBeInTheDocument();
	});

	test('throws outside of PermissionProvider', () => {
		const onError = vi.spyOn(console, 'error').mockImplementation(() => {
			// React logs the error it rethrows
		});

		expect(() =>
			render(<PermissionGate permission={EDIT}>x</PermissionGate>),
		).toThrow(new UiContextException('PermissionProvider'));

		onError.mockRestore();
	});
});

describe(usePermission, () => {
	test.each([
		[EDIT, undefined, true],
		[DELETE, undefined, false],
		[[READ, EDIT], undefined, true],
		[[READ, DELETE], undefined, false],
		[[READ, DELETE], 'any', true],
		[['users.edit', DELETE], 'any', false],
		[[READ, EDIT], 'all', true],
	] as const)(
		'says whether %j (%s) is granted: %s',
		(asked, match, granted) => {
			const { result } = renderHook(() => usePermission(asked, match), {
				wrapper: Provider,
			});

			expect(result.current).toBe(granted);
		},
	);

	test('throws outside of PermissionProvider', () => {
		const onError = vi.spyOn(console, 'error').mockImplementation(() => {
			// React logs the error it rethrows
		});

		expect(() => renderHook(() => usePermission(EDIT))).toThrow(
			'PermissionProvider must wrap current context',
		);

		onError.mockRestore();
	});
});
