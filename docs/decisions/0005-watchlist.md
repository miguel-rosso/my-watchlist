# 0005 — Watchlist tab

Status: accepted · Section: Watchlist

## Context

The home tab is the densest screen: ticker, breathing glows, live summary, sortable + swipeable + reorderable rows, news, pull-to-refresh, and skeleton/error states. Built MVVM: `use-watchlist-view-model` derives everything; `watchlist-view` is presentation.

## Decisions

### 1. ViewModel derives, View renders

`useWatchlistViewModel` composes the atomic hooks and `useMemo`-derives the decorated rows (chg/up/isFav/flash) via `decorateRows` and the 24h summary (`useWatchlistSummary`: avg, gainers, decliners). No derived selectors live in the store (they'd allocate per tick and re-render everything). The View reads only the ViewModel.

### 2. Scroll only fades the greeting; the header is persistent

The title + 24h avg pill live in the persistent `AppHeader` (rendered by the tabs layout), so there is **no collapse bar**. A single `useAnimatedScrollHandler` writes `scrollY`; one `useAnimatedStyle` fades the big greeting out (`[0,64]→[1,0]`). The ticker is a single permanently-pinned `GlassBar` below the AppHeader. Hooks are split so none run conditionally: `WatchlistView` branches on status → `WatchlistReady` owns the scroll handler.

### 3. Reusable row + shared pieces

`asset-row` (avatar · name/symbol · sparkline · odometer price + % · trailing) is shared with favorites and search. The price flashes green/red on tick then eases back when the store clears `flash` (`scheduleFlashClear`, 750ms). Other extracted pieces: `ticker`, `summary-card`, `live-dot`, `profile-avatar`, and `news-list`.

### 4. News is sourced in the ViewModel, passed by prop

Market news is static content in `src/data/news.ts`. The ViewModel exposes `news: NEWS[lang]` and the View renders `<NewsList items={vm.news} count={3} />`; the component is purely presentational and never imports the data module itself.

### 5. Pull-to-refresh uses RN RefreshControl

Gold-tinted `RefreshControl` (the design sanctions this over a hand-rolled spinner), with `progressViewOffset` to clear the ticker bar.

### 6. Summary count-up captured with useState, not a ref

The avg counts up from 0 on open then tracks live. The mount value is captured via lazy `useState` init — reading `useRef().current` during render is disallowed by the React Compiler.

### 7. Drag-to-reorder via a "Custom" mode

The gold **Custom** pill (in `SortRow`) toggles `reorderMode`: entering it commits the current order through `reorder` (which nulls `sort`) and enables a vertical-only reorder pan + grip; picking any sort pill exits it. Implemented with `react-native-reorderable-list` (`ReorderableList` / `reorderItems`), avoiding the long-press collision with the row's peek. Edit mode resets on blur (`useFocusEffect`) but the manual order persists in the store. Sorting via the sort pills (`setSort('change'|'price'|'name')`, asc/desc flip) covers the assignment's ordering requirement.

## Consequences

- Watchlist renders skeleton → ready/error/empty; live ticks flash prices; sort pills flip asc/desc with a rotating chevron; swipe favorites/removes; tap opens detail; long-press fires peek (overlay in 0009); Custom mode drag-reorders. Type-checks, lints, tests green.
