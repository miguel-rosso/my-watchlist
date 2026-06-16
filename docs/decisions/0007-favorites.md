# 0007 — Favorites tab

Status: accepted · Section: Favorites

## Decisions

- **MVVM:** `use-favorites-view-model` derives rows from `favIds` (always `isFav: true`);
  `favorites-view` renders.
- **Same row, no swipe.** Reuses `AssetRow` + the gold `StarButton`, but rows are a plain
  `PressableScale` (tap → detail, `onLongPress` → peek via RN Pressable, no Gesture
  Handler) — matching the prototype, where swipe is disabled on favorite rows.
- Tapping the gold star removes the asset (`favoritesActions.toggleFav`, which toasts).
- Title + "{n} pinned assets"; a star-icon **empty state** when there are no favorites.
- Reorder is deferred for the same reason as the watchlist (see 0005); `reorder` is
  wired in the slice and exposed by the ViewModel for a later drop-in.

## Consequences

- Favorites persists across sessions (favIds in `partialize`). Type-checks, lints clean.
