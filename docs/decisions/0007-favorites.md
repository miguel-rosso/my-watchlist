# 0007 — Favorites tab

Status: accepted · Section: Favorites

## Decisions

- **MVVM:** `use-favorites-view-model` derives rows from `favIds` (always `isFav: true`, via `decorateRows(favIds, instruments, () => true)`) and exposes market `status`/`conn`/`retry`; `favorites-view` renders.
- **Same row, no swipe, with drag-to-reorder.** Reuses `AssetRow` + the gold `StarButton`. Rows live in a `ReorderableList`: tap → detail, **long-press → drag-to-reorder** (`useReorderableDrag`, gated `Gesture.Pan().activeOffsetY([-12,12])`), **avatar → peek** (`onAvatarPress`). No swipe (matching the prototype). `onReorder` persists order via `favoritesActions.reorder`.
- Tapping the gold star removes the asset (`favoritesActions.toggleFav`, which toasts).
- **Gated on market status.** The view shows `WatchlistSkeleton`/`WatchlistError` before rows and a live/recon dot from `conn`. The "Favorites" title lives in the persistent `AppHeader`; the in-view header shows the status + an `interp(t.pinned, count)` line. A star-icon **empty state** (`FavoritesEmpty`) when there are no favorites.

## Consequences

- Favorites + their manual order persist across sessions (favIds in `partialize`). Type-checks, lints clean.
