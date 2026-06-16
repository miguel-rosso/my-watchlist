# 0005 — Watchlist tab

Status: accepted · Section: Watchlist

## Context

The home tab is the densest screen: ticker, breathing glows, collapsing header,
live summary, sortable + swipeable rows, news, pull-to-refresh, and skeleton/error
states. Built MVVM: `use-watchlist-view-model` derives everything; `watchlist-view`
is presentation.

## Decisions

### 1. ViewModel derives, View renders

`useWatchlistViewModel` composes the atomic hooks and `useMemo`-derives the decorated
rows (chg/up/isFav/flash) and the 24h summary (avg, gainers, decliners). No derived
selectors live in the store (they'd allocate per tick and re-render everything). The
View reads only the ViewModel.

### 2. Scroll-driven header on one shared value

A single `useAnimatedScrollHandler` writes `scrollY`; two `useAnimatedStyle`s read it:
the big greeting fades out (`[0,64]→[1,0]`) and the collapsed header fades/translates
in (`[44,90]`). The always-on ticker bar and the collapsed header are absolute,
`pointerEvents="none"` overlays at the top; the collapsed header (mini ticker + title +
avg pill) fades in over the ticker bar. Hooks are split so none run conditionally:
`WatchlistView` branches on status → `WatchlistReady` owns the scroll hooks.

### 3. Reusable row + shared pieces

`asset-row` (avatar · name/symbol · sparkline · odometer price + % · trailing) is
shared with favorites and search. The price flashes green/red on tick then eases back
when the store clears `flash`. Other extracted pieces: `ticker`, `summary-card`,
`news-list`, `live-dot`, `profile-avatar`.

### 4. Pull-to-refresh uses RN RefreshControl

Gold-tinted `RefreshControl` (the design sanctions this over a hand-rolled spinner),
with `progressViewOffset` to clear the ticker bar.

### 5. Summary count-up captured with useState, not a ref

The avg counts up from 0 on open then tracks live. The mount value is captured via
`useState(avg)` lazy init — reading `useRef().current` during render is disallowed by
the React Compiler.

### 6. Drag-to-reorder deferred (known limitation)

Rows already carry swipe (fav/remove) + tap (detail) + long-press (peek). Long-press
drag-to-reorder collides with the long-press peek and, composed with the swipe Pan,
is gesture-fragile to land correctly without on-device testing. Rather than ship a
janky reorder, it's deferred: the store already exposes `watchlistActions.reorder` /
`favoritesActions.reorder`, so adding a custom GH+Reanimated reorder (or a maintained
lib once it supports Reanimated 4) is a localized follow-up. Sorting via the sort pills
fully covers the assignment's ordering requirement.

## Consequences

- Watchlist renders skeleton → ready/error/empty; live ticks flash prices; sort pills
  flip asc/desc with a rotating chevron; swipe favorites/removes; tap opens detail;
  long-press fires peek (overlay added in 0009). Type-checks, lints, tests green.
