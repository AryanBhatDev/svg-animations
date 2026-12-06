# Quiver site rules

Behaviour and performance rules for every page of quiver-svg.com (Next 16 App Router, `cacheComponents` + `partialPrefetching` on). Each rule is a checkable requirement, then why. Visual taste is set by the owner; icon motion follows [motion-brief.md](motion-brief.md). Comparisons are with a 2026-12 audit of a leading component-library site (Aceternity UI).

## Navigation and persistent UI

1. **Persistent chrome lives in a layout above the segment that changes.** Header, docs rail, and the editor's icon list keep their DOM node, scroll, search text and focus across navigations between their pages. Why: a layout never re-renders on navigation; a page, or a layout inside `[name]`, is a new instance per param.
2. **A list shared by sibling routes sits in a route-group layout** (e.g. `app/icons/(editor)/layout.tsx` over `(editor)/[name]/page.tsx`), reading the current item with `useSelectedLayoutSegment()` or `usePathname()`. Why: keeps `/icons` free of the sidebar and the sidebar free of per-icon props.
3. **Data shared by sibling routes is sent once, by the layout, or kept out of the payload entirely.** A page's RSC payload carries only that page's own data. Large shared lists (the editor's icon summaries, the browser's preview motions) are prerendered at build into one static JSON file, preloaded by the layout and fetched once per page load into a lazy store (`lib/lazy-store.ts`). Why: a page prop repeated on every route is re-downloaded on every switch, and once a route's App Shell is cached, Next can answer a sibling switch with the whole route's payload, so a list sent by the layout would ride along on every switch.
4. **Module-level variables are never used to fake persistence** (saved query, saved scroll). Why: they are the symptom of rule 1 being broken, and they outlive the page that owns them.
5. **The current item is marked `aria-current="page"` and visibly distinct** (weight + tint, not colour alone). Why: screen readers and colour-blind users need it.
6. **On a cold load, the current item in a long list is scrolled into view (centred) before the list's first paint** (`useLayoutEffect` on the first render that draws it). A list fed by a lazy JSON store (rule 3) draws, and centres, in the frame its data lands, never visibly scrolling. On in-app navigation, the list's scroll is left exactly where the user put it. Why: Aceternity misses the first; remounting misses the second.
7. **Push navigations scroll the content area to top; Back/Forward restore the previous scroll.** Use `<Link>` / `router.push` defaults; pass `scroll: false` only when the content area itself did not change. Why: native expectation; Next restores on traversal.
8. **Focus stays on the clicked or keyboard-activated link after a client navigation.** Why: keyboard users keep their place in the list; losing focus to `<body>` restarts Tab order.
9. **Transient UI (menus, popovers, dialogs) closes on navigation and when its page is hidden**: `Link onNavigate` or a `useLayoutEffect` cleanup. Persistent view state (list view mode, expanded groups, search) stays. Why: Cache Components keeps up to 3 visited routes alive in `<Activity>`.
10. **Per-visit resets use a narrow `key`** (the editor's tuning state), never a key on a subtree containing persistent chrome. Why: a key above the list remounts the list.

## Loading and performance

11. **Every route is prerendered static** (`○` in `next build`), with `generateStaticParams` for param routes. Why: TTFB is a CDN hit; Aceternity serves cached HTML at the edge too.
12. **Links prefetch by default; long lists of links prefetch on intent** (`prefetch={false}` until pointerenter/focus, then `prefetch={true}`, as the editor's list and the docs' `prefetch={active ? true : 'auto'}` do). With partial prefetching, `router.prefetch` fetches only a route's shared App Shell; once that is cached, a sibling switch through it is a full dynamic request (root layout and metadata, ~5 KB for an editor switch), while a per-link prefetch reads the page's static segment (~3 KB). Touch has no hover, so a tap in the phone dialog takes the full request: measured 6.1 KB transferred against 4.3 KB for a hover-prefetched switch (headers included, 2026-12). Prefetching the dialog's visible rows instead would spend ~14 x 4.3 KB on every open to save ~2 KB on one tap, so touch stays on the tap path. Why: viewport prefetch of 200 rows floods the network; intent prefetch still makes the click instant (Aceternity: hover prefetch, 230 ms to new content).
13. **A route's RSC payload stays under ~40 KB gzip; an editor switch about 3 KB (a per-link prefetch reads the page's static segment, rule 12).** Measure with the `rsc: 1` responses in DevTools. Why: header links prefetch `/`, `/icons`, `/docs` on every cold page view.
14. **Client props carry only what the component renders** (summaries, not full catalog entries). Why: everything passed to a client component is serialized into HTML and every prefetch.
15. **A page stays under ~3,000 DOM nodes at first render.** Long generated content (code files, lists) renders only the visible part: virtualize lists, render folded code as its visible lines only. Why: Activity keeps 3 routes alive, so DOM cost is paid three times.
16. **No `loading.tsx` or skeleton on static routes.** With prefetch, the old page stays until the new one is ready (Aceternity: no skeletons, no progress bar). Add a skeleton only for real streamed data, sized to the final content. Why: a skeleton flash on a 100 ms navigation reads as slower.
17. **CLS stays below 0.01 on every route, both themes, desktop and 390 px.** Reserve size for media, previews and late text (`aspect-ratio`, fixed heights). Why: ours is ~0 today; keep it.
18. **Fonts load through `next/font`** from the pinned list; a face is preloaded only where it renders above the fold (`preload: false` otherwise). Why: preloads compete with the LCP.
19. **Images use `next/image` with explicit `width`/`height` or `sizes`; below-the-fold media is lazy; videos carry `poster`, `muted`, `playsInline`, `preload="none"` until in view.** Why: Aceternity serves WebP with immutable caching and lazy-loads everything off-screen.
20. **Expensive client work runs off the critical path**: lazy-load formatters and generators (`import()`), defer non-visible animation until in view. Why: keeps long tasks under 50 ms at load.

## Motion and feedback

21. **Every interface motion has a reason (feedback, orientation or continuity) and lasts 120–250 ms with ease-out.** Why: Linear/Stripe restraint; Emil's skills set the craft bar.
22. **Navigation has no page-transition animation.** Why: speed is the feel; the shared nav indicator is the only continuity cue.
23. **A theme switch changes every colour in one frame**: suppress transitions on `<html>` for the swap (class added for two frames), or use one deliberate View Transition. Why: per-element colour transitions at mixed durations make the swap ripple.
24. **Every action confirms in place within 100 ms**: copy turns into a check for ~1.5 s and announces through one shared `aria-live="polite"` region. Why: Aceternity announces "Install command copied"; silence reads as failure.
25. **All motion has a reduced-motion variant**: CSS under `prefers-reduced-motion: reduce`, Motion via `MotionConfig reducedMotion="user"`; autoplaying loops pause. Why: PRODUCT.md commitment.

## Accessibility and keyboard

26. **A skip link is the first Tab stop on every page.** Why: Aceternity has none; we do; keep it.
27. **Every interactive element shows a `:focus-visible` ring that meets 3:1 contrast in both themes.** Why: keyboard is part of the product.
28. **Each page's search is reachable by `/` and Cmd/Ctrl+K**, focusing the existing input (no separate palette until there is more than one thing to search). Why: shortcut parity with every component-library site.
29. **Lists support Arrow keys, Home/End, PageUp/PageDown, Enter, with one roving Tab stop.** Why: 200+ items are unusable by Tab alone.
30. **Dialogs and drawers are native `<dialog>` with `showModal()`: Escape closes, focus moves in on open and returns to the trigger on close, the page behind is inert.** Why: Aceternity's menu has no dialog role, ignores Escape and leaves focus behind it.
31. **Touch targets are at least 44 × 44 px on coarse pointers** (expand the hit area with padding or a pseudo-element if the visual must stay smaller). Why: Aceternity's 32 px header buttons are a miss.

## Code and copy UX

32. **The install command is the first copyable thing on an icon page, one click to copy.** Why: PRODUCT.md, one command to own it.
33. **Package manager and language choices persist across pages and visits.** Why: set once, honoured everywhere.
34. **Code highlights synchronously with a tiny tokenizer (sugar-high), and only the lines shown are highlighted.** Why: re-highlighting a 400-line file on every dial change is wasted main-thread time.
35. **Long files fold to a fixed height with a "Show all N lines" button that has `aria-expanded`; folding back scrolls the block's top into view.** Why: the page stays scannable.
36. **Copy writes exactly what is shown** (tuned config included) and is disabled while the code is still generating. Why: what you see is what you install.

## Mobile

37. **No horizontal scroll at 360 px on any route.** Why: baseline.
38. **Desktop sidebars become one button that opens a full-screen `<dialog>`**, current item scrolled into view, search focused; selecting an item closes it. Why: matches our editor list today; Aceternity's menu does the same visually.
39. **Mobile-only UI stays out of the desktop DOM tab order and vice versa** (`hidden` / `lg:hidden`, not just off-screen). Why: duplicate stops confuse keyboard and screen-reader users.

## Theming

40. **The theme is applied by an inline `<head>` script before first paint, with CSS `color-scheme` set per theme.** Why: no flash and native form controls and scrollbars match.
41. **Theme choice persists in `localStorage`; with none saved, follow `prefers-color-scheme`**, including live changes to the OS setting (owner decision, 2026-12). Why: respects the OS setting the way Aceternity's `system` default does.
42. **Every page is checked in both themes** (screenshots at 1440 and 390) before merge. Why: tokens drift in the theme nobody looked at.
