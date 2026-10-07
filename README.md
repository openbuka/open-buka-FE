# OpenBuka

A complete, responsive food-discovery frontend built with Next.js 16.4, React 19, TypeScript and Tailwind CSS 4. The visual foundations come from the supplied [OpenBuka Figma library](https://www.figma.com/design/kvmQID0dv8FKcvvWUTAR6V/openbuka?node-id=7-6).

## Run locally

```sh
npm install
npm run dev
```

Visit http://localhost:3000. Use Node.js 22.13+ or 24 LTS.

## Verification

```sh
npm run lint
npm run build
npx playwright install chromium
# With the development server running in another terminal:
npm test
# Or point the same suite at a running production preview:
PLAYWRIGHT_BASE_URL=http://localhost:3001 npm test
```

The browser suite covers search, URL-persisted filters, empty results, saved-place persistence, profile tabs, cart quantities and totals, demo checkout, recommendations, onboarding downloads, keyboard navigation, accessibility, local links and image loading. Layout checks cover all 35 application routes plus the 404 state at **320, 375, 390, 414, 768, 1024, 1280, 1440 and 1920px** (324 route/width combinations). All routes receive automated WCAG 2.2 AA scans at 320px and 1440px; drawers are checked at all nine widths. These automated checks complement visual review and do not replace a screen-reader audit.

`npm run format` formats the frontend and tests. `node scripts/review.mjs review` captures every route at 390px and 1440px, produces contact sheets and records overflow/broken-image checks in `/tmp/openbuka-review/review`. Set `REVIEW_URL` to inspect a production preview instead. Run one Playwright suite at a time so its trace output is not overwritten.

`node scripts/performance.mjs` measures cold mobile page loads against a production preview on port 3001 (4× CPU slowdown, 10Mbps, 100ms latency), including paint timing, layout shift and transfer sizes. It writes the measurements to `/tmp/openbuka-review/performance.json`.

## Structure

- `app/`: pages, metadata, shared layout, loading/error/404 states and responsive styles.
- `components/`: navigation, discovery, profile/menu, cart, editorial and form components.
- `data/catalog.ts`: typed fictional businesses, menus, categories, chefs, stories, reviews and demo metrics.
- `lib/discovery.ts`: pure filtering and recommendation logic.
- `components/providers.tsx`: device-local city, saved places and bag state, with safe hydration and persistence.
- `public/images/manifest.json`: photography sources and licences. Fonts and photography are served locally.
- `tests/`: functional regression coverage, full-route accessibility and the nine-width layout matrix.

The Figma palette is declared as CSS variables at the start of `app/globals.css`: cream `#f4f0e7` / `#f8f5ee`, ink `#12172a`, orange `#e8590c`, and supporting semantic shades. Space Grotesk is self-hosted as a 22KB variable WOFF2 font (400–700), replacing four TTF downloads totalling 277KB. The compact vendor card adapts Figma node `31:7`, including its locally downloaded separator asset.

## Frontend preview boundaries

All businesses, prices, ratings, reviews, badges, opening states, distances, chef profiles and stories are illustrative. Food photography does not represent the fictional businesses. The UI identifies this wherever relevant.

Search and filters run against the catalogue and remain in the URL through reloads and return navigation. Recommendations honour budget, mood, city, availability and the demo distance. Saved places and bag contents survive reloads on the same device. The bag supports multiple kitchens in one city, quantity changes, removal, pickup and estimated per-kitchen delivery charges, and a demo checkout. Closed kitchens and incompatible fulfilment options prevent checkout.

No live authentication, order submission, payment processing, geolocation, support inbox or business registration service is connected. Guest access is a preview. Contact and onboarding forms produce downloads and do not transmit personal data. Replace the catalogue adapter and connect these services before accepting real customers.

Set `NEXT_PUBLIC_SITE_URL` to the eventual origin for canonical and social URLs. Search indexing is off by default; set `NEXT_PUBLIC_INDEXABLE=true` only when real content and live service policies are ready. No fabricated business/review structured data is emitted.
