# Production JavaScript bundle warning

**Question:** What is driving the large production chunks, and what is the safest next step?

**Date:** 2026-11-26

## Finding

The route components are already lazy-loaded, but the configured vendor chunking appears not to match this install's resolved dependency paths. The strongest evidence is in `vite.config.ts`: `getPackageName()` splits an ID at the first `node_modules/` and assumes the next path segment is the package name. The installed tree and build output show dependency IDs under paths such as `node_modules/.deno/zod@4.6.7/node_modules/zod/...`; for such an ID, the helper reads `.deno` as the package name. That value matches none of the configured vendor groups, so the helper returns `undefined` and leaves the dependency to Rollup's default chunking.

This is consistent with the production output: despite explicit `vendor-react`, `vendor-supabase`, `vendor-editor`, `vendor-ui`, and other groups in `vite.config.ts`, `dist/assets` contains no corresponding vendor chunks. It instead has a 1,705 KB `index` entry chunk, a 1,702 KB `CatalogAdmin` chunk, and a 563 KB `Home` chunk. Their gzip sizes are 489 KB, 471 KB, and 203 KB respectively. The entry plus the Home route alone total at least 692 KB gzip before their other imported chunks and CSS; the entry plus the admin route total at least 960 KB gzip.

An in-memory Rollup bundle report confirms the source mix. The main entry is dominated by `react-dom` (645 KB rendered), Supabase Auth (275 KB), Sentry Replay (266 KB), Framer Motion (247 KB), and GSAP (172 KB). The admin chunk is dominated by ProseMirror/Tiptap, TanStack Table, DnD Kit, and Recharts. The Home route is dominated by `dotted-map` (351 KB rendered), followed by Motion packages. These module sizes are rendered pre-gzip contributions; they are attribution data, not independent network-transfer amounts.

## Evidence in this repository

- `src/App.jsx` declares `Home`, `Buy`, `AuthPage`, `CatalogAdmin`, `CourseAccess`, legal pages, and other route components with `React.lazy(() => import(...))`, and renders them under `Suspense`. React documents that `lazy()` defers loading a component until it is rendered. This means route-level splitting exists; the large entry chunk is a separate issue. ([React `lazy`](https://react.dev/reference/react/lazy))
- `vite.config.ts` groups packages by names such as `react`, `@supabase/*`, `@tiptap/*`, and `@radix-ui/*`, using a helper that assumes a flat `node_modules/<package>` path.
- The build used Vite 7.3.7 and the emitted dependency warning referred to a file under `node_modules/.deno/zod@4.6.7/node_modules/zod/`, confirming this workspace uses the nested `.deno` package layout.
- The generated `dist/assets` directory has the large entry and route files listed above, but no configured `vendor-*` files.
- An in-memory Rollup report listed each chunk's largest rendered modules and confirmed IDs use the nested `.deno/<package>@<version>/node_modules/<package>/...` form. This identifies both the vendor-matcher defect and the large libraries in each chunk.
- The current build's chunk-size warning is meaningful: Vite 7's default `build.chunkSizeWarningLimit` is 500 kB and compares the uncompressed JavaScript size, explaining why the warning appears even though gzip sizes are lower. Raising that limit would only hide the signal. ([Vite 7 build options](https://v7.vite.dev/config/build-options))

## Recommended next step

Keep the existing route-level lazy loading. Do not apply the package matcher fix by itself: the experiment below showed it increases compressed JavaScript for the shell and tested routes. Instead, use module attribution to identify feature-only libraries pulled into the shell, then defer them at the feature boundary (for example, load the map only where it is rendered). Rebuild and compare these same route graphs before keeping each change. Follow with browser measurements of network bytes, LCP, and long tasks on representative hardware; bundle graphs alone do not show user-perceived load time.

Vite supports code-split dynamic imports and preloads the direct dependencies of dynamic chunks in parallel, so preserve the existing route lazy-loading while measuring the corrected shared chunk layout. ([Vite build optimizations](https://v7.vite.dev/guide/features))

## Matcher experiment

The recommended matcher change was tested and reverted after a same-build comparison. The corrected matcher created the named vendor chunks, but Rollup then made the entry import vendor chunks used by charts, GSAP, UI, Supabase, and motion. It also emitted a circular dependency warning (`vendor-motion -> vendor-ui -> vendor-motion`).

| Route graph (sum of gzip-compressed JS files) | Original layout | Corrected matcher | Change |
|---|---:|---:|---:|
| App shell before a route component | 489 KB | 672 KB | +37% |
| Home route | 716 KB | 858 KB | +20% |
| Admin route | 977 KB | 1,013 KB | +4% |

The route graph includes the entry and its statically imported chunks, plus the selected lazy route and its static chunks. It does not include CSS, browser cache effects, HTTP headers, request timing, or runtime work. This is a build-level comparison, not a browser timing result. The helper was restored to its original state because this change increased compressed JavaScript in all three graphs.

The next experiment should avoid assigning broad package groups that make feature-only libraries static entry dependencies. Use per-route/module attribution to defer heavy feature code from the shared shell, then remeasure the same route graphs. Browser-based LCP, long-task, and network timing still needs an available browser session.
