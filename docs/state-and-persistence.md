# State & persistence

How app state is stored, structured and saved across restarts. MyWatchlist uses a **single Zustand store** split into
slices, consumed through small "atomic" hooks, and persisted to device storage.

**Where it lives:** `src/state/store.ts` (the store + persistence) · `src/state/slices/*.slice.ts` (the slices) ·
`src/state/hooks/*.ts` (atomic hooks the UI uses) · `src/state/storage.ts` (the storage adapter) ·
`src/state/types.ts` (`RootState`).

## One store, many slices

The store is built with `create<RootState>()(devtools(persist(...)))` — the double `()` is required by Zustand v5 + TS.
`RootState` is the intersection of every slice. Each slice (`session`, `market`, `watchlist`, `favorites`, `alerts`,
`ui`, `settings`, plus a `root` reset) lives in its own file and **separates state from actions**:

```ts
export const counterInitialState = { counter: { value: 0 } };
export const createCounterSlice = (set, get) => ({
  ...counterInitialState,
  counterActions: { increment: () => set((s) => ({ counter: { value: s.counter.value + 1 } })) },
});
```

Keeping actions in their own object means they are **stable** (never trigger re-renders) and easy to keep out of
persistence. The `<name>InitialState` export is reused both to build the slice and to reset it in tests.

## Atomic hooks (why the UI never calls the store directly)

Components and viewmodels read state through small hooks in `state/hooks/` (`useWatchlistIds`, `useTheme`,
`useMarketActions`, …) instead of `useStore` directly. Zustand compares selector results with `===`, so returning a
**primitive or the stable actions object** means a component only re-renders when *its* slice of state changes —
returning a fresh composite object would re-render on every store update. This is the main performance lever.

**Adding a slice:** create `slices/<name>.slice.ts` with a `<name>InitialState` → add it to the `RootState`
intersection in `types.ts` → spread it in `store.ts` → reset it in `root.slice.ts` → add atomic hooks → if it must
survive restarts, add it to `partialize` (below).

## Persistence

The `persist` middleware writes to **AsyncStorage** through `createJSONStorage` (`storage.ts` documents a one-line
swap to MMKV if write throughput ever matters). Two rules keep it correct:

- **`partialize` chooses what to save** — and never includes actions (functions aren't serializable). Saved today:
  - `session` → `screen`
  - `watchlist` → `ids`, `sort`, `sortDir`, `seeded`
  - `favorites` → `ids`
  - `alerts` → `items`
  - `settings` → `theme`, `lang`
  - `market` and `ui` are **transient** — live prices and overlay state are intentionally not persisted.
- **`version` + `migrate` handle schema changes** — the store is `version: 2`; on upgrade from v1 the migration resets
  the saved watchlist/favorites ids to the CoinGecko defaults (`DEFAULT_WATCHLIST_IDS` / `DEFAULT_FAVORITE_IDS` in
  `src/state/defaults.ts`; the old ids weren't valid CoinGecko ids), while
  preserving sort, theme, language, alerts and session. A custom per-slice `merge` deep-merges saved data onto the
  current defaults so adding a new field never wipes existing state.

## Hydration

On launch the persist middleware rehydrates from storage and flips the `hydrated` flag; the splash screen waits for it
(see [`routing.md`](routing.md)) so the saved watchlist and theme are applied before the first frame the user sees.
