# EFT Wannab

An Escape from Tarkov barter/quest tracker. Tracks items needed for trader barters, hideout crafts, and quest hand-ins, with a persistent wishlist and progress state saved to `localStorage`.

## Background

The original codebase was built by an offshore Fiverr team in Vue.js. It was incomplete, buggy, and difficult to continue from. Rather than patch it, this is a full rewrite in React + TypeScript targeting `eft-react/` in the same repository.

## How this was built

The rewrite was done in a single Claude Code session using a swarm of specialised agents. The process followed roughly this sequence:

**1. Stack selection**
The first discussion was about what to keep vs. replace. The data (JSON files from a 2021 scrape) and images were worth reusing. Everything else — framework, state management, styling — was chosen fresh. React 18 + TypeScript strict mode was a stated requirement. Vite was chosen for fast HMR and first-class TS support. Zustand over Redux or Context because the state surface is small and flat. Tailwind v4 (CSS-first, no config file) over v3 because the `@theme {}` block approach mapped cleanly to a custom EFT palette.

**2. Data audit before writing code**
Before any components were written, the JSON data files were audited. The game data had been scraped in 2021 and referenced item image filenames using a MediaWiki MD5 hash CDN path. 536 URLs were pre-computed and tested; 13 of 47 missing images downloaded successfully. The remaining 34 had been renamed on the wiki since the scrape. The decision made here was to serve local images only and show a `?` placeholder for missing ones — no runtime wiki fallback, which would have added network dependency and failure modes to a static app.

One data bug was found at this stage: a U+200E invisible character in an image filename in `items.json` (`clin_wiper`). Fixed in the source JSON.

**3. Architecture decisions**
State was split into two Zustand stores based on mutability:
- `useUserStore` — all user-mutable state (wishlist, quest progress, trader levels, compact mode, hidden items), persisted to `localStorage` under the key `"user"`
- `useGameStore` — read-only game data loaded once at module init from bundled JSON

The `localStorage` format was designed to be backwards-compatible with the old Vue app's save format (`{ user_data: {...} }` wrapper), and load does a deep merge with `DEFAULT_USER` so missing fields from old saves don't crash anything.

**4. Implementation by parallel agents**
Six `coder` agents ran in parallel, each responsible for a slice of the app (types + stores, HomePage + BartersPage, CraftingPage + QuestsPage, SettingsPage + ItemIcon, CSS theme, data pipeline). A `cicd-engineer` agent set up the two GitHub Actions workflows (CI on push/PR, PR preview comment).

**5. Review and bug triage**
A `reviewer` agent did a full code review and produced `REVIEW.md`. Three critical bugs were found and fixed:

- **Peacekeeper quests invisible** — `TRADER_ORDER` had `'peacemaker'` instead of `'peacekeeper'`, causing the entire section to filter to empty.
- **Compact wishlist wrong counts** — deduplication used `Set<string>` and took the first-seen count per item, discarding counts from subsequent wishlisted trades. Fixed by accumulating totals per item ID.
- **Old localStorage saves crashing on load** — parsed data was returned as-is with no merge. If an old save was missing fields, downstream spread operators would throw. Fixed with explicit merge against `DEFAULT_USER`.

**6. Tests**
A `tester` agent wrote a Vitest suite covering the store actions, compact wishlist dedup logic, quest search filtering, and the next-5-quests slice logic. 42 tests, all passing.

**7. Cleanup**
A `code-analyzer` agent reviewed complexity, removed wrapper components that added no value, and replaced magic strings with named constants.

## Visual design

The EFT dark military aesthetic — chosen by the agent tasked with the CSS. Key palette:
- Background: `#0d100e` (near-black green)
- Surface: `#141a16` / `#1a2218`
- Accent: `#c8a051` (amber/gold)
- Borders: `#2a3a2e` (dark green-grey)

All colours are defined as CSS variables in `src/index.css` under `@theme {}` and mapped to Tailwind utility classes.

## Known issues

- `TradeCard.tsx` and `AccordionSection.tsx` in `src/components/common/` are never imported — all pages have inline implementations. Dead code, harmless.
- `src/data/wiki_image_urls.json` is no longer imported anywhere.
- 34 item images are missing (wiki filenames changed since the 2021 data scrape) — render as `?` placeholder.
- The `setCompact(true)` resize handler in `HomePage.tsx` writes to `localStorage` on every resize event below 768px with no guard against redundant writes.

---

## Running locally

```bash
cd eft-react
npm install
npm run dev
```

Dev server runs at http://localhost:5173.

## Build

```bash
npm run build
```

## Tests

```bash
npm test
```
