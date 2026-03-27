# EFT Wannab React Rewrite — Session Summary

## Project Context

Full rewrite of an incomplete Vue.js EFT barter/quest tracker (originally built by an offshore Fiverr team) into a clean React + TypeScript stack. The original code was buggy and incomplete. The rewrite targets a new folder `eft-react/` inside the same repository.

---

## Stack Chosen

| Layer | Choice | Reason |
|---|---|---|
| Framework | React 18 + TypeScript (strict) | User requirement |
| Build | Vite v8 | Fast HMR, first-class TS support |
| Styling | Tailwind CSS v4 (CSS-first) | No config file needed, `@theme {}` block in CSS |
| State | Zustand | Minimal boilerplate, functional `set()` pattern |
| Routing | React Router v6 | Standard, lightweight |
| Tests | Vitest + jsdom | Native ES module support, Vite integration |
| CI/CD | GitHub Actions | Two workflows: CI on push/PR, PR preview comment |

---

## Agents Spawned

All agents used model **claude-sonnet-4-6** (inherited from parent session).

| # | Agent Type | Task | Tokens Used | Tool Calls |
|---|---|---|---|---|
| 1 | `coder` | Types, store, routing (App.tsx, useUserStore, useGameStore, types) | ~30k | ~20 |
| 2 | `coder` | HomePage + BartersPage | ~35k | ~22 |
| 3 | `coder` | CraftingPage + QuestsPage | ~30k | ~18 |
| 4 | `coder` | SettingsPage + ItemIcon component | ~25k | ~15 |
| 5 | `coder` | CSS theme (index.css, EFT dark aesthetic) | ~15k | ~8 |
| 6 | `coder` | Data pipeline (JSON loading, idTrades/idQuests enrichment) | ~20k | ~12 |
| 7 | `coder` | Image asset download via wiki MD5 CDN pattern | ~30k | ~25 |
| 8 | `cicd-engineer` | GitHub Actions CI + deploy-preview workflows | 22,641 | 7 |
| 9 | `reviewer` | Full code review → REVIEW.md with critical bugs flagged | 54,648 | 13 |
| 10 | `tester` | Vitest test suite (38 tests across 4 files) | 54,961 | 30 |
| 11 | `coder` (image-fallback) | Attempted wiki CDN fallback in ItemIcon — reverted per user request | 49,874 | 25 |
| 12 | `code-analyzer` | Complexity/readability review + named constants, removed wrapper components | 68,715 | 33 |

**Total agent tokens (tracked):** ~437k input+output across agents
**Note:** Overall session token count (including main conversation) is available in the Anthropic Console under Usage. Token costs per model: Sonnet 4.6 = $3/M input, $15/M output.

---

## Key Decisions Made

### Visual Theme
EFT military dark aesthetic — chosen by Claude. Key palette:
- Background: `#0d100e` (near-black green)
- Surface: `#141a16` / `#1a2218`
- Accent: `#c8a051` (amber/gold)
- Borders: `#2a3a2e` (dark green-grey)

### Image Strategy
The game data (from 2021) references filenames that mostly exist on the EFT wiki CDN using a MediaWiki MD5 hash path pattern:
```
https://static.wikia.nocookie.net/escapefromtarkov_gamepedia/images/{md5[0]}/{md5[:2]}/{filename}/revision/latest
```
- Pre-computed 536 URLs into `src/data/wiki_image_urls.json`
- 13 of 47 missing images downloaded successfully; 34 remain 404 (filenames renamed on wiki since 2021)
- **User decision**: No runtime wiki fallback — just serve local files. Items with no image show `?` placeholder.

### localStorage Format
- Key: `"user"`
- Supports legacy Vue app format (`{ user_data: {...} }` wrapper)
- Load merges with `DEFAULT_USER` to handle missing fields from old saves

### State Architecture
- `useUserStore` — all user-mutable data (wishlist, quests, levels, compact mode, hidden items)
- `useGameStore` — read-only game data loaded at module init from bundled JSON
- Both stores written with flat functional actions, no reducers

---

## Bugs Fixed (Critical)

### 1. Peacekeeper quest section invisible
**File:** `src/pages/QuestsPage.tsx:7`
**Bug:** `TRADER_ORDER` contained `'peacemaker'` — no quest data exists under that key, so the entire section was filtered out.
**Fix:** Changed to `'peacekeeper'`, removed the `resolveQuestDataKey` alias workaround.

### 2. Compact wishlist showed wrong counts
**File:** `src/pages/HomePage.tsx`
**Bug:** Deduplication used `Set<string>` and took the first-seen count per item ID, discarding counts from subsequent trades.
**Fix:** Changed to accumulate total counts per item ID across all wishlisted trades using `Record<string, number>`.

### 3. Old localStorage data could crash
**File:** `src/store/useUserStore.ts:35`
**Bug:** Parsed localStorage data was returned as-is with no merge. If an old save was missing fields (e.g., `hidden_items`), spread operators downstream would crash.
**Fix:** Added `{ ...DEFAULT_USER, ...data, level: { ...DEFAULT_USER.level, ...data.level } }` merge on load.

---

## Files Produced

```
eft-react/
├── .github/
│   └── workflows/
│       ├── ci.yml                    # Build + type-check on push/PR
│       └── deploy-preview.yml        # PR build status comment
├── public/
│   └── images/
│       ├── items/                    # Downloaded game item icons
│       └── traders/                  # Trader portrait images
├── src/
│   ├── components/common/
│   │   ├── ItemIcon.tsx              # Shared item icon with count badge
│   │   ├── TradeCard.tsx             # (exists, not used by pages)
│   │   └── AccordionSection.tsx      # (exists, not used by pages)
│   ├── data/
│   │   ├── wiki_image_urls.json      # Pre-computed CDN URLs (not imported)
│   │   └── *.json                    # Game data files
│   ├── pages/
│   │   ├── HomePage.tsx              # Wishlist + next 5 quests dashboard
│   │   ├── BartersPage.tsx           # Per-trader trade accordion
│   │   ├── CraftingPage.tsx          # Hideout crafting station accordion
│   │   ├── QuestsPage.tsx            # Quest tracker with search + partial counts
│   │   └── SettingsPage.tsx          # Settings, hidden items, danger zone
│   ├── store/
│   │   ├── useUserStore.ts           # All user state + localStorage persistence
│   │   └── useGameStore.ts           # Read-only game data
│   ├── test/
│   │   ├── setup.ts                  # localStorage mock, beforeEach reset
│   │   ├── useUserStore.test.ts      # 38 tests covering all store actions
│   │   ├── compact.test.ts           # CompactWishlist dedup logic
│   │   ├── questFilter.test.ts       # QuestsPage search filter
│   │   └── nextQuests.test.ts        # HomePage next-5 slice logic
│   ├── types/index.ts                # All TypeScript interfaces
│   ├── App.tsx                       # Router + nav bar
│   ├── main.tsx                      # Entry point
│   └── index.css                     # Tailwind v4 theme + global styles
├── docs/
│   └── session-summary.md            # This file
├── REVIEW.md                         # Detailed code review from reviewer agent
├── package.json
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts
```

---

## Known Remaining Issues

- `TradeCard.tsx` and `AccordionSection.tsx` in `src/components/common/` are never imported by any page (all pages have inline implementations). These are dead code but harmless.
- `wiki_image_urls.json` is no longer imported anywhere — can be deleted or kept as a reference.
- The `setCompact(true)` resize handler in `HomePage.tsx` writes to localStorage on every resize event below 768px (no guard against writing when already compact). Low priority.
- 34 item images are still missing (wiki filenames changed since 2021 data scrape) — show as `?` placeholder.
