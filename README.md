# OpenBuka

A responsive food-discovery frontend and vendor workspace built with Next.js 16.5, React 19, TypeScript and Tailwind CSS 4. The visual foundations come from the supplied [OpenBuka Figma library](https://www.figma.com/design/kvmQID0dv8FKcvvWUTAR6V/openbuka?node-id=7-6).

Shared controls use shadcn/ui, Radix primitives and Lucide icons. Use `Input`, `SearchInput`, `NativeSelect` and `Textarea` from `components/ui` across the storefront and workspaces. Their field styling lives in `components/ui/form-controls.css`, including the 1px focus border and the dark navigation select. [shadcn/ui documentation](https://ui.shadcn.com/docs)

Application, contact, checkout, homepage search and meal-finder forms use React Hook Form with Zod resolvers. Shared schemas live in `lib/form-schemas.ts`, and `components/forms/form-control.tsx` connects shadcn fields to labels, validation messages and error focus.

## Run locally

```sh
npm install
npm run dev
```

Visit http://localhost:3000. Use Node.js 22.13+ or 24 LTS.

## Foodie email sign-in

The public `/sign-in` page uses Supabase Auth. A patron enters their email, verifies the code from their inbox and returns to their wishlist. The public navigation then shows **My account**, where they can sign out. The wishlist and bag stay in the current browser.

1. Enable the Email provider and new user sign-ups in your Supabase project. Use six-digit email OTPs. Include `{{ .Token }}` in the **Confirm signup** and **Magic Link** email templates so both new and returning patrons receive the code. [Passwordless email sign-in](https://supabase.com/docs/guides/auth/auth-email-passwordless)
2. Configure the project's SMTP sender for delivery to patrons. [Supabase SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp)
3. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` on the Next.js server, in `.env.local` for local development, then restart the server. A legacy `SUPABASE_ANON_KEY` also works. Use HTTPS when deploying.

The server verifies the code with Supabase and stores the resulting access token in an HTTP-only cookie for the lifetime of that token. Patrons can request a new code when their session expires.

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

The admin browser tests start their own local server with a temporary database and a test administrator. They run the production build automatically when it is missing or predates the admin routes.

The browser suite covers search, URL-persisted filters, empty results, saved-place persistence, profile tabs, cart quantities and totals, demo checkout, recommendations, onboarding downloads, keyboard navigation, accessibility, local links and image loading. Layout checks cover all 36 application routes plus the 404 state at **320, 375, 390, 414, 768, 1024, 1280, 1440 and 1920px** (333 route/width combinations). All routes receive automated WCAG 2.2 AA scans at 320px and 1440px; drawers are checked at all nine widths. These automated checks complement visual review and do not replace a screen-reader audit.

`npm run format` formats the frontend and tests. `node scripts/review.mjs review` captures every route at 390px and 1440px, produces contact sheets and records overflow/broken-image checks in `/tmp/openbuka-review/review`. Set `REVIEW_URL` to inspect a production preview instead. Run one Playwright suite at a time so its trace output is not overwritten.

`node scripts/performance.mjs` measures cold mobile page loads against a production preview on port 3001 (4× CPU slowdown, 10Mbps, 100ms latency), including paint timing, layout shift and transfer sizes. It writes the measurements to `/tmp/openbuka-review/performance.json`.

## Vendor application

New vendors can [sign up](http://localhost:3000/vendor/sign-up) by choosing a business type and role, entering a sample business name and verifying the demo email. Verification opens the new workspace immediately. [Returning vendors](http://localhost:3000/vendor/sign-in) use the work email `vendor@example.test` and preview code `246810`. Sign-in opens the last workspace used, on the home page for its role. To always open a particular business, switch to it, reopen the workspace switcher in the header and choose **Set as sign-in default**. The demo account starts at Wuse 2 with management access and also has order desk access at Gwarinpa.

In **Menu → Add dish** or **Edit dish**, vendors can upload a JPG, PNG or WebP up to 5 MB. In **Storefront**, a manager can set an outlet’s cover photo, story, state, neighbourhood and weekly hours, then publish its shareable page. Published kitchens and dishes appear in Discover and Food. Patrons can save favourites and place a pay-at-pickup order. Orders enter the outlet’s queue and reserve the requested portions. **Settings → Outlet status** controls whether an outlet accepts orders during its opening hours.

In **Suppliers**, managers can register businesses that deliver ready-made food for resale or supply the kitchen with ingredients and other goods. In **Inventory**, managers and kitchen staff can enter opening stock, set reorder levels and record deliveries against a supplier. They record kitchen usage, waste and resale sales as stock movements. Each outlet keeps its own balances and history. Customer orders continue to reserve portions in **Menu**.

Local development and self-hosted servers store storefronts, menu photos, stock, pickup orders and admin accounts in `.openbuka/storefronts.sqlite`. Set `OPENBUKA_STOREFRONT_DB` to use a specific SQLite file. For durable records, run this SQLite-backed version on a server with a persistent writable volume. The shared preview login uses an HTTP-only device cookie to restore the vendor’s saved kitchens after a successful sign-in from the same browser. Customers can visit a published kitchen from other browsers. Deleting the vendor account removes its storefronts.

On Vercel Functions and AWS Lambda, the default SQLite file lives in the function’s temporary directory. Public browsing can serve the built-in catalogue before a database exists. Writes in this mode belong to one function instance and can disappear when it is recycled. Running the admin provisioning command on a developer machine only creates an account in the database that command opens. Durable vendor and admin data on Vercel requires a shared external database integration. [Vercel filesystem support](https://vercel.com/docs/functions/runtimes#file-system-support)

The vendor sign-in preview runs in one Node.js process. The adapter in `lib/vendor-identity.ts` holds temporary sessions, memberships, outlet availability and order progress. Each outlet has its own queue. Management and order-desk staff can accept a ticket, mark it ready and complete the handoff. Sample tickets live in `lib/vendor-orders.ts`, with menu and sales examples in `components/vendor/dashboard-data.ts`. Server actions in `app/vendor/actions.ts` handle the forms and HTTP-only vendor cookies. Restarting the server clears preview sessions. When the vendor API is available, connect its verification, membership, session and order endpoints at the adapter.

## Admin workspace

Administrators sign in at [Admin sign in](http://localhost:3000/admin/sign-in) with their work email and password. To provision an account, run the following in the app environment, using the administrator's email address. The command prompts for a password and stores its hash in the same SQLite database used by the app.

```bash
npm run admin:create -- you@example.com
```

**Dashboard** shows registration and publication counts alongside open reviews. **Applications** lets an administrator start a review, approve it, or decline it with a reason. The vendor can read the decision and review note in Settings. **Activity** records who changed a review, when it changed and the note they left. Application decisions track onboarding. Vendors control storefront publication.

In **Vendors**, choose **View details** to inspect a draft or published outlet, its vendor contact, menu, photos, opening hours and application status. **Manage account** opens the owner’s profile and links to their other registered stores.

In **Users**, select **Add user** to create an administrator, vendor or foodie. Administrators use the password you set. New vendors receive a draft business with a main outlet and sign in at `/vendor/sign-in` using an email code. Foodies request their code at `/sign-in`. Both email flows use the Supabase configuration above. Existing demo vendors continue to use their device-bound preview login.

Open a user to edit their name or email, suspend or restore access, or confirm permanent deletion. Deleting a vendor also removes its outlets, menus, orders, inventory and supplier records. Deleting a foodie blocks access to OpenBuka until an administrator adds the account again. Your own profile and password are available under **Account settings** in the header profile menu.

## Web application components

The [workspace component library](http://localhost:3000/workspace) contains working desktop and mobile examples for four roles. Vendor order fulfilment, admin application review, foodie purchase history and supplier purchase orders use the same navigation, cards, table and feedback components. These previews use sample records and local state.

Workspace components live in `components/workspace/`. Import field controls from `fields.tsx` and table, card, button, status, lifecycle and callout primitives from `records.tsx`. The [form fields](http://localhost:3000/workspace/fields), [actions and feedback](http://localhost:3000/workspace/components), and [tables and cards](http://localhost:3000/workspace/tables) views demonstrate their usage. The workspace layout loads their scoped styles and self-hosted Inter font. Use `WorkspacePeriodFilter` from `sales.tsx` for calendar presets and custom reporting ranges. The desktop shell follows the [vendor Figma dashboard](https://www.figma.com/design/kvmQID0dv8FKcvvWUTAR6V/openbuka?node-id=1315-1416). The [web component review sheet](https://www.figma.com/design/kvmQID0dv8FKcvvWUTAR6V/openbuka?node-id=2766-804) and [role table examples](https://www.figma.com/design/kvmQID0dv8FKcvvWUTAR6V/openbuka?node-id=2766-1096) live in the same file.

## Structure

- `app/`: pages, metadata, shared layout, loading/error/404 states and responsive styles.
- `components/`: navigation, discovery, profile/menu, cart, editorial and form components.
- `data/catalog.ts`: typed fictional businesses, menus, categories, chefs, stories, reviews and demo metrics.
- `lib/discovery.ts`: pure filtering and recommendation logic.
- `components/providers.tsx`: device-local city, saved places and bag state, with safe hydration and persistence.
- `public/images/manifest.json`: photography sources and licences. Fonts and photography are served locally.
- `tests/`: functional regression coverage, full-route accessibility and the nine-width layout matrix.

The Figma palette is declared as CSS variables at the start of `app/globals.css`: cream `#f4f0e7` / `#f8f5ee`, ink `#12172a`, orange `#e8590c`, and supporting semantic shades. Space Grotesk is self-hosted as a 22KB variable WOFF2 font (400–700), replacing four TTF downloads totalling 277KB. The compact vendor card adapts Figma node `31:7`, including its locally downloaded separator asset.

The homepage kitchen slider uses shadcn Carousel (Embla), with swipe and keyboard navigation, seven-second rotation, pause controls, offscreen/hidden-tab suspension and reduced-motion support. Ravins Place appears first and is searchable and saveable in the catalogue.

The homepage mobile-app section has separate Android / Google Play and iOS / App Store download actions, with links in the footer and mobile menu. Set `NEXT_PUBLIC_ANDROID_APP_URL` and `NEXT_PUBLIC_IOS_APP_URL` to the published HTTPS store listings, then rebuild. Until a valid link is supplied, that platform’s button remains disabled with a visible availability note; no store URL is guessed.

## Frontend preview boundaries

Selected demo dishes have percentage-off badges and struck-through original prices. `data/food-highlights.ts` holds illustrative original prices and dish-level ratings; `Food.price` is always the current price used by cards, filters, recommendations and the bag. Rating filters and sorting on `/food` use dish ratings. Ravins uses clearly labelled sample prices; its unconfirmed offers and ratings remain unset.

Footer and contact-page social icons share `lib/social-links.ts`. Set `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_TIKTOK_URL`, `NEXT_PUBLIC_FACEBOOK_URL`, and `NEXT_PUBLIC_X_URL` to OpenBuka’s official HTTPS profile URLs. Unconfigured icons stay disabled; configured links open in a new tab. Small monochrome brand marks are local SVGs because the installed Lucide release does not include brand icons.

Business profiles without a linked listing source, plus their prices, ratings, reviews, badges, opening states, distances, chef profiles and stories, are illustrative. Ravins Place uses the shared restaurant profile, menu cards and bag flow, alongside its sourced photos, address and phone number. Its four menu prices are explicitly marked as samples, not confirmed restaurant prices. Demo pickup is configured separately from its unknown live opening hours and fulfilment services; no customer ratings are invented. Food photography does not represent the fictional businesses. The UI identifies this wherever relevant.

The Food page lists individual dishes, including Ravins Place’s publicly pictured food in `data/ravins-menu.ts`. `foods` and `discoveryFoods` share the same priced catalogue, including Ravins dishes with `priceKind: "sample"`. Regional cuisine definitions live in `data/regions.ts`: Northern and Southern include their three zones, and dishes can be associated with more than one zone. Cuisine tags follow food traditions, independently of a kitchen’s city.

Search and filters run against the catalogue and remain in the URL through reloads and return navigation. Recommendations honour budget, mood, city, availability and the demo distance. Saved places and bag contents survive reloads on the same device. The bag supports multiple kitchens in one city, quantity changes, removal, pickup and estimated per-kitchen delivery charges, and a demo checkout. Closed kitchens and incompatible fulfilment options prevent checkout.

Foodies and admin-created vendors use the email provider configured above. Published storefronts accept pickup orders. The sample catalogue checkout, online payment processing, geolocation, the support inbox and shared demo vendor login remain preview flows. Contact and onboarding forms produce local downloads.

Set `NEXT_PUBLIC_SITE_URL` to the eventual origin for canonical and social URLs. Search indexing is off by default; set `NEXT_PUBLIC_INDEXABLE=true` only when real content and live service policies are ready. No fabricated business/review structured data is emitted.
