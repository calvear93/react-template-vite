# Skill: IoC, feature flags and routing

The full API for each library is in its README:
[`ioc`](../../src/libs/ioc/README.md) · [`feature`](../../src/libs/feature/README.md) ·
[`router`](../../src/libs/router/README.md).

## IoC (`#libs/ioc`, wired in `src/app/app.ioc.ts`)

- `createContainer()` returns `{ container, InversionOfControlProvider, useInjection }`.
  Register dependencies with `container.bind(token, value)`.
- Tokens are classes (the type is inferred) or strings (pass the generic:
  `useInjection<Api>('api')`).
- Import `useInjection` **relatively from `app.ioc.ts`**, not from `#libs/ioc`.
- `container.resolve(token)` works outside React too, for example in route loaders.
- Replacing the container in a test: [`testing`](testing.md) → Shape.

## Feature flags (`#libs/feature`, wired in `src/app/app.features.ts`)

- Declare flags as `new FeatureHandler({ FLAG_NAME: boolean })`, with flag names in
  SCREAMING_SNAKE_CASE. `linkStorageToFeatureHandler` lets you override a flag in
  `localStorage`/`sessionStorage` with the `::FLAG_NAME` key.
- `useFeature('FLAG')` returns a **tuple**: `[enabled, setEnabled]`.
- Versioned components go in `X.v1.tsx` / `X.v2.tsx`. Use
  `withFeatures({ features: { FLAG: X_v1 | lazy(...) }, fallback, loading })`, which renders the
  first enabled variant (scaffold: `react-component-versioned`).

## Routing (`#libs/router`, table in `src/app/app.routes.tsx`)

- `#libs/router` re-exports `react-router`. Import `Link`, `useParams` and the rest from it.
- Routes are `{ <namespace>: RouteDefinition[] } satisfies Record<string, RouteDefinition[]>`.
- A `Layout` key wraps its children and `loading` sets the Suspense fallback for that branch.
  Use a layout route for guards such as auth (see the router README).
- `lazy: () => import('./pages/x/X.page.tsx')` code-splits the page through its default export
  ([`structure-state`](structure-state.md) → page files). `loader` works with `useLoaderData`,
  and `ErrorBoundary` takes an error page.
- A router in a test: [`testing`](testing.md) → Shape.

### A page with filters

The filters are mounted once and stay: their values, the focus and what is being typed survive a
change of filter, search or page. The URL holds them (a link shares them, a reload restores them)
and **only the results reload**:

- read them from `useSearchParams` and write them with `setParams(next, { replace: true })` — no
  history entry per filter, so going back leaves the page;
- the hook that loads the results keeps the last rows while it reloads; a `DataTable` shows that
  with `status='loading'` (its rows stay, out of reach, and its head keeps working) and a failure
  with `status='error'` + `onRetry`; any other results go in a `LoadingOverlay` around them only
  (it makes its content inert: never put the filters in it). An answer overtaken by a later
  change is dropped;
- never unmount the filters to show the loading: no early `return <Loading />` for the page, no
  `key` derived from the filters, no Suspense boundary or `loading` fallback around them (they
  flicker, lose the focus and what was typed).

```tsx
export function OrdersPage() {
	const [params, setParams] = useSearchParams();
	const filters = {
		q: params.get('q') ?? '',
		page: Number(params.get('page') ?? 1),
	};
	const { rows, total, loading, error } = useOrders(filters); // keeps the last rows meanwhile
	const apply = (next: Partial<typeof filters>) =>
		setParams(toSearch({ ...filters, page: 1, ...next }), {
			replace: true,
		});

	return (
		<Page>
			<PageHeader title='Pedidos' />
			<Card aria-label='Filtros'>
				<FilterBar
					autoSubmit
					onSubmit={(data) =>
						apply({ q: String(data.get('q') ?? '') })
					}
				>
					{/* fields */}
				</FilterBar>
			</Card>
			<LoadingOverlay
				visible={loading && rows.length > 0}
				label='Consultando pedidos'
			>
				{error ? (
					<Alert kind='danger' title='No se pudo consultar' />
				) : (
					<DataTable
						/* columns, rows, empty */ footer={
							<Pager
								page={filters.page}
								total={total}
								onPageChange={(page) => apply({ page })}
							/>
						}
					/>
				)}
			</LoadingOverlay>
		</Page>
	);
}
```
