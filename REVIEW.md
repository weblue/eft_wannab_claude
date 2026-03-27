# Code Review — EFT Wannab React App

## Summary

The Vue-to-React rewrite is largely functional and structurally sound for a frontend-only SPA. State management via Zustand with localStorage persistence is well-implemented, and the immutable update pattern is applied consistently throughout the store. However, there are several correctness bugs that will surface during real use — most critically a hardcoded trader name mismatch that breaks the entire quests page, an image path bug in QuestsPage that strips the `/images/items/` prefix, and a compact-mode deduplication logic that drops per-trade counts rather than summing them. There is also a React hook stability issue that triggers unnecessary localStorage writes on every viewport resize. The codebase has duplicated component implementations (ItemTile in BartersPage, ItemImg in CraftingPage, and the common ItemIcon component all solve the same problem), and the AccordionSection component is never used — all pages implement their own accordion from scratch. Accessibility has gaps on nearly every interactive element.

---

## Issues Found

### Critical (must fix)

- **[src/pages/QuestsPage.tsx:6]** `TRADER_ORDER` includes `'peacemaker'` but the actual data key (used in `staticData.quest_orders`, `quests`, and `staticData.trader_images`) is `'peacekeeper'`. The workaround at lines 22, 31, 88 (`traderKey === 'peacemaker' ? 'peacekeeper' : traderKey`) is defensive but the root array is still wrong. `traderKeys` (line 35) filters against `staticData.quest_orders[t]`, so if `quest_orders` has no `'peacemaker'` key, the Peacekeeper section disappears from the quests page entirely. The alias should not be needed; change `'peacemaker'` to `'peacekeeper'` in `TRADER_ORDER` and remove the alias workaround throughout.

- **[src/pages/QuestsPage.tsx:249]** Item image path is missing the `/images/items/` prefix. The code renders `src={item.img}` directly, but `ItemInfo.img` is just a filename (e.g. `"clin_wiper.png"`), not a URL. Every other component in the codebase correctly constructs `'/images/items/' + item.img`. This will produce broken images for all quest cost items in QuestsPage.

- **[src/pages/HomePage.tsx:12-23]** The compact-mode deduplication in `CompactWishlist` is incorrect per spec. It shows only unique items by ID but discards counts — it takes the count of whichever trade listed the item first. The spec says compact mode should "deduplicate cost items", which implies accumulating the total quantity needed across all wishlisted trades. A user who wishes for two trades each requiring 3 LEDX will see "3 LEDX" instead of "6 LEDX". Fix by summing counts per item ID instead of taking the first occurrence.

- **[src/store/useUserStore.ts:35]** The migration path for old localStorage format is unsafe. `'user_data' in parsed` succeeds on any object that has that key — but `parsed` is typed as `{ user_data?: UserData } | UserData`. If the stored JSON happens to be a `UserData` object that also has an `user_data` field (possible as game data evolves), it will incorrectly re-wrap. More critically, the loaded result is cast directly with `as UserData` without validating required fields. If localStorage contains a partial or outdated object missing `hidden_items` or `partial_quests`, the app will crash at runtime when those are accessed. Add field-level defaults or a merge with `DEFAULT_USER` after loading.

### Warnings (should fix)

- **[src/pages/HomePage.tsx:287-294]** The `useEffect` that forces compact mode on mobile writes to persistent localStorage state (`setCompact(true)`) every time the viewport crosses 768px downward. This means: (a) every resize event below 768px calls `setCompact` even if compact is already `true`, triggering a Zustand `set` and a `localStorage.setItem` on every event, and (b) the user's explicit preference is overwritten without an easy way to undo. The check should at minimum guard with `if (!s.userData.compact)` before writing, and the resize handler should debounce. The effect dependency on `setCompact` is correct since Zustand store actions are stable, but the logic inside is not guarded.

- **[src/pages/BartersPage.tsx:116]** The React key for cost items is `costItem.id + idx` (string concatenation, not a tuple). If two different items share an ID prefix that happens to collide with another item's ID followed by its index (e.g. item `"ab"` at index `0` vs item `"a"` at index `"b0"`), keys would collide. Use a separator: `` `${costItem.id}-${idx}` ``. The same pattern appears correctly in `src/components/common/TradeCard.tsx:38` but is missing the separator in BartersPage's local `TradeCard`.

- **[src/pages/CraftingPage.tsx:54]** Cost items in `CraftCard` use `key={i}` (plain index). If the cost array is reordered or filtered, React will reconcile incorrectly. Use `key={ci.id}` instead. The same item can theoretically appear twice in a cost list (though uncommon in EFT data), so `key={ci.id + '-' + i}` is safer.

- **[src/pages/CraftingPage.tsx:110-126]** The `booze_generator` special case flattens all level buckets into a single list, ignoring the station's current level setting entirely. The level stepper is hidden for booze_generator (`!isBooze` guard at line 146), so this is intentional — but if the data ever adds level-gated booze crafts, they will all show regardless. A comment explaining the intentional design would prevent future regressions.

- **[src/components/common/ItemIcon.tsx:27-34]** The fallback logic has a subtle bug. `currentSrc` is derived as `src ?? localSrc`. On the first render `src` is `null`, so `currentSrc === localSrc` is true. After the first error, `setSrc(wikiSrc)` is called and `src` becomes the wiki URL. On the next render, `currentSrc` is the wiki URL, so `currentSrc === localSrc` is now false and `currentSrc !== wikiSrc` is also false — but the condition `currentSrc === localSrc && wikiSrc` correctly routes to the wiki fallback only on the first failure. The second failure path (`setFailed(true)`) is reached correctly. However: if `item` is defined but `item.img` points to a missing file AND `itemId` is not provided (no `wikiSrc`), the `handleError` function enters the `else` branch and sets `failed = true` as expected — this works. The actual subtle bug is that when `src` state changes from `null` to `wikiSrc`, `currentSrc` inside `handleError` is a stale closure capturing the previous value of `src` (which is `null`, not `wikiSrc`). The closure re-evaluates `currentSrc` as `src ?? localSrc`. Since `src` is captured at closure creation time (before `setSrc` runs), the second error will evaluate with the old `src = null`, making `currentSrc === localSrc` true again and causing an infinite retry loop back to the wiki URL. Lift `handleError` out of the render or use a ref to track the current phase.

- **[src/pages/QuestsPage.tsx:139]** When not searching, the quest list renders `questIds` (the full ordered list from `staticData.quest_orders`). When searching, it renders `visibleQuestIds`. This dual-list logic is redundant and potentially confusing — `visibleQuestIds` is already the filtered subset of `questIds`. The simpler expression `(search ? visibleQuestIds : questIds).map(...)` at line 139 works but the earlier `if (search && visibleQuestIds.length === 0) return null` at line 86 means the section is hidden when search yields nothing — which is correct. However, completed quests are always rendered with their strikethrough regardless of the search filter. A search for an item name will show matching quests but also still render completed quests. This may be intentional but is inconsistent with the spec which says "search filters by item name."

- **[src/store/useGameStore.ts:21-26]** All six JSON imports are cast via `as unknown as T`. This silences TypeScript entirely for game data shape validation. If a JSON file has a structural mismatch (e.g. `id_trades.json` missing the `trader` field required by `IdTradesData`), there will be no compile-time error. This is acceptable for static bundled JSON but means runtime type errors will surface as hard-to-debug `undefined` dereferences. Consider adding a runtime shape assertion or Zod schema for at least the critical `StaticData` fields accessed everywhere.

- **[src/pages/HomePage.tsx:79-178]** `HomePage.tsx` defines its own local `TradeCard` and `QuestCard` components that are separate implementations from `src/components/common/TradeCard.tsx`. The common `TradeCard` is never used by `HomePage`. Similarly, `BartersPage.tsx` defines its own `TradeCard`. There are now three different `TradeCard` implementations and two different `QuestCard`-style renderers in the app. This violates DRY and means bug fixes or UI changes must be applied in multiple places.

- **[src/components/common/AccordionSection.tsx]** This component exists but is not imported or used anywhere. All three pages (`BartersPage`, `CraftingPage`, `QuestsPage`) implement their own accordion from scratch. The common component should replace the inline implementations, or it should be removed to avoid confusion.

### Minor (nice to have)

- **[src/pages/HomePage.tsx:56-57]** `img` tags in `CompactWishlist` (line 57) and the local `TradeCard` (lines 107, 138, 155) are missing `alt` attributes. `title` is present (used for tooltips) but `alt` is required for accessibility and screen readers. All images in the codebase should have `alt` text; only `BartersPage.tsx`'s `ItemTile` and the common `ItemIcon` set `alt` correctly.

- **[src/pages/QuestsPage.tsx:131-133]** The accordion caret icon logic is inverted relative to every other accordion in the app. In `BartersPage` and `CraftingPage`, the caret shows `▼` when open and `►` (or a rotated version) when closed. In `QuestsPage` the caret shows `▲` when open and `▼` when closed. This is not wrong per se but is inconsistent with the rest of the UI.

- **[src/pages/SettingsPage.tsx:78]** `setTimeout` inside an event handler is not cleaned up. If the component unmounts before the 2-second timer fires (e.g. user navigates away immediately after reset), `setResetFeedback(false)` will be called on an unmounted component. React 18 suppresses the warning about setState on unmounted components but it is still a latent issue. Store the timeout ID and clear it in a `useEffect` cleanup.

- **[src/pages/BartersPage.tsx:302]** `openTraders` initial state defaults to `[staticData.traders[0] ?? 'prapor']`. If `staticData.traders` is empty (e.g. data file is missing), this correctly falls back to `'prapor'`. However, a missing trader in the accordion state does not cause a crash — it just means an accordion is "open" but won't render. This is safe but the fallback feels fragile; the initial open state could simply be an empty array.

- **[src/types/index.ts:22-23]** `CostItem.count` is typed as `string | number`. This union requires `Number(c.count)` coercions throughout the codebase (at least 8 call sites). If the data source always produces strings or always produces numbers, the union can be narrowed. If both occur in the JSON, a comment explaining why the union exists would prevent future reviewers from "cleaning it up" incorrectly.

- **[src/pages/HomePage.tsx:301]** `wishCount` is computed from `userData.wish_trades.filter((tid) => !!idTrades[tid]).length`. This filters out stale trade IDs (trades that no longer exist in the data). However, the compact wishlist at line 12 iterates `userData.wish_trades` without filtering stale IDs — it only guards with `idTrades[tid]?.cost ?? []` producing an empty array. This means stale IDs produce empty cost arrays that are silently ignored. The normal (non-compact) trade list at line 357 also handles this with `idTrades[tid] ? <TradeCard> : null`. Behavior is safe but the `wishCount` and the actual rendered count may diverge in edge cases if `idTrades[tid]` exists but has no cost items.

- **[src/pages/BartersPage.tsx:225, 249]** The level decrement/increment buttons inside the accordion header use `e.stopPropagation()` correctly to avoid toggling the accordion. However the outer `div` wrapping them (line 224) also has `onClick={(e) => e.stopPropagation()}` which is redundant since the buttons already stop propagation. Not harmful, just noisy.

- **[src/pages/QuestsPage.tsx:262]** The partial quest input does not clamp user input. `setPartialQuest` is called with `Number(e.target.value)` directly, but `setPartialQuest` in the store (useUserStore.ts:122) only guards `count <= 0` — it does not clamp to `max`. The HTML `max` attribute prevents the stepper UI from going over, but a user can type an arbitrary number in the field and it will be stored. The `HomePage.tsx` QuestCard at line 248 does clamp (`Math.min(max, Math.max(0, Number(...)))`), making the two quest input behaviors inconsistent.

---

## Positive Observations

- The Zustand store is well-structured. All mutations use the functional `set((s) => ...)` form, produce new object references correctly (no state mutation), and always persist to localStorage atomically within the same call. The `completeQuest` action correctly clears partial progress in one transaction.

- The `useUserStore.ts` old-format migration (lines 33-35) demonstrates thoughtful backwards compatibility handling for the Vue.js predecessor's storage format.

- `ItemIcon.tsx` is the only component with a proper two-stage image fallback (local file → wiki CDN → placeholder) and `onError` handling. This is good defensive UX for a game app where item images may be missing.

- The `locked` field filtering in `BartersPage.tsx` (line 171) correctly gates quest-locked trades behind quest completion before showing them, matching the spec.

- Crafting page correctly iterates levels `0..N` inclusive (line 120), matching the spec that level 0 crafts should be shown.

- `TradeCard.tsx` (common component) correctly uses `type="button"` on its wishlist toggle, preventing accidental form submission if the component is ever used inside a form.

- `AccordionSection.tsx` uses a CSS rotation transform for the caret rather than swapping icon characters, which is smoother and more accessible.

- The `resetAllData` action (useUserStore.ts:180-183) correctly spreads `DEFAULT_USER` to avoid sharing the reference, preventing accidental mutation of the defaults.

---

## Recommended Next Steps

1. **Fix the Peacekeeper name bug** in `QuestsPage.tsx:6` — change `'peacemaker'` to `'peacekeeper'` and remove the alias workaround. This is a user-visible functional bug.

2. **Fix the missing image path prefix** in `QuestsPage.tsx:249` — prepend `'/images/items/'` to `item.img`. All quest item images are broken without this.

3. **Fix compact mode count accumulation** in `HomePage.tsx:12-23` — sum counts across all wishlisted trades per item ID instead of deduplicating by first-seen.

4. **Fix the `ItemIcon` stale closure** in `ItemIcon.tsx:27-34` — use a `useRef` to track which image source is currently active rather than relying on closed-over state values in the error handler.

5. **Add missing `alt` attributes** to all `img` tags in `HomePage.tsx` and `QuestsPage.tsx`. This is a baseline accessibility requirement.

6. **Clamp partial quest input** in `QuestsPage.tsx:262` to match the clamping already done in `HomePage.tsx:248`. The store does not enforce the upper bound.

7. **Add a `DEFAULT_USER` merge** after loading from localStorage in `useUserStore.ts:35` to handle missing fields from older stored data formats gracefully.

8. **Consolidate the three `TradeCard` implementations** — adopt `src/components/common/TradeCard.tsx` everywhere, or delete it and keep one page-level version. Do the same for the two `QuestCard` renderers.

9. **Either use `AccordionSection.tsx` in the pages** or delete the file. Having an unused common component creates confusion about the intended architecture.

10. **Guard the `setCompact(true)` resize effect** in `HomePage.tsx:289` so it does not overwrite user preferences or write to localStorage on every resize event below the breakpoint.
