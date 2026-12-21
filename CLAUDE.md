# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev                          # next dev (also rewrites AGENTS.md — commit it with your work)
npm run build                        # next build — also the main correctness gate
npm run lint                         # eslint (flat config, next core-web-vitals + typescript)
npx tsc --noEmit                     # typecheck (no script for it)
npm test                             # vitest run, all lib/**/*.test.ts
npx vitest run lib/canvas/layout.test.ts   # one file
npx vitest run -t "tileSources"            # tests matching a name
```

Tests are pure-logic unit tests in a `node` environment (no DOM, no React rendering). Anything worth
testing is kept in `lib/` as plain functions; components are verified in a real browser.

## What this is

A single-person portfolio: Next.js 16.5 App Router with `cacheComponents` and `partialPrefetching`,
React 19.3, Tailwind v4 (through the `@tailwindcss/turbopack` loader in `next.config.ts`, no
PostCSS config), GSAP 3 (ScrollTrigger, Observer, Draggable) and Lenis. The design brief and the
owner's decisions are in `docs/superpowers/specs/2026-12-20-portfolio-design.md`; read it before
changing behaviour. Some of its "left to the builder" items were decided differently in code (page
transitions use React `<ViewTransition>`, not a `TransitionLink`).

## Content

All content lives in `content/site.ts` (identity, Information page) and `content/projects.ts`
(ordered projects; order = homepage order), typed by `content/types.ts`. Both are placeholders
marked `REPLACE`. Changing content must not require component changes: optional project fields
(`with`, `client`, `role`, `stack`, `link`, `awards`) render only when present. Images come from
picsum through `lib/img.ts` (`remotePatterns` in `next.config.ts` allows them).

## Architecture worth knowing before editing

**Pre-paint inline scripts.** `components/ThemeScript.tsx` inlines `themeInitScript`
(`lib/theme.ts`) and `preloaderGateScript` (`lib/intro.ts`) in `<head>`. They set
`html[data-theme]`, `html[data-js]` and `html[data-preloading]` before first paint. Each script
mirrors a testable TS function (`resolveTheme`, `shouldShowPreloader`): change both together.
CSS hides animated-in content only under `html[data-js]`, so the site renders fully without JS; the
gate script drops `data-js` after 6 s if the app never hydrates (`markHydrated` restores it).

**Intro sequencing.** The preloader runs once per session (sessionStorage) on whatever page loads
first. Other animations wait for it via `onIntroDone()` in `lib/intro.ts`, never on timers.

**Cache Components and `<Activity>`.** Pages hidden by navigation stay mounted in `<Activity>` and
their effect cleanups run on hide. Long-lived things (the home canvas engine, Lenis) are therefore
set up in effects and fully torn down in cleanup. State that must survive leaving and returning to
home lives in module scope (`lib/canvas/store.ts`), not in components. Lenis is a ref-counted
singleton (`components/motion/SmoothScroll.ts`); pages opt in with `<SmoothScroll />`.

**Home canvas.** `components/home/useCanvasEngine.ts` runs one `gsap.ticker` loop that writes every
tile's `transform` directly (no React state per frame). Layout maths is pure and tested in
`lib/canvas/layout.ts`: `exploreLayout` / `gridLayout` / `listLayout` return slots plus a wrap
`period`, and `wrapRange` makes the field endless. `lib/canvas/tiles.ts` repeats projects so explore
always has whole rows of 4 (≥ 12 tiles; duplicates are hidden from assistive tech).

**Project pages.** `app/project/[slug]/page.tsx` keeps a static shell and puts everything
URL-dependent in `ProjectContent` inside `<Suspense>`. Unknown slugs are rejected in `proxy.ts`
(Next 16's renamed middleware) by rewriting to a non-route, because a `notFound()` streamed under
Cache Components still returns HTTP 200. Project colours are applied as CSS variables (`--bg`,
`--fg`, `--fg-2`, `--fg-3`, see `lib/projectTheme.ts`) both by an inline script for hard loads and
by `<ProjectTheme>` for client navigations. `components/InlineScript.tsx` is the pattern for an
inline script that runs only on server HTML.

**Typography.** Redaction and its degraded cuts (10…100) are self-hosted via Fontsource
(`lib/fonts.ts`). Effects step letters through cuts by index (`lib/cuts.ts`, `lib/degrade.ts`).
Letter widths are locked in `em` (`lib/emWidths.ts`) before animating so nothing reflows.

**Styling.** Theme tokens are CSS variables in `app/globals.css`, exposed to Tailwind through
`@theme inline` (`bg-bg`, `text-fg-2`, `font-r35`, `ease-site`…). Much of the site uses named
classes in `globals.css` rather than utilities.

**Motion rules.** Every effect checks `lib/media.ts`: `prefersReducedMotion()` disables letter
degrade, inertia and parallax (reveals become fades); cursor effects run only on
`isFinePointerDesktop()` (fine pointer, ≥ 768 px). Import GSAP from `@/lib/gsap` so plugins are
registered once.
