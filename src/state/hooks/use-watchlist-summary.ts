import { useMemo } from 'react';

import { useInstruments } from '@/state/hooks/use-market';
import { useWatchIds } from '@/state/hooks/use-watchlist';
import { decorateRows } from '@/utils/instrument-display';

// A DERIVED hook (not a plain atomic selector): it reads two atomic hooks (instruments + ids) and COMPUTES
// a summary from them with useMemo (so the maths only re-runs when the inputs change). Single source for the
// watchlist's 24h roll-up (avg change + gainers/decliners), shared by the Watchlist ViewModel and the
// persistent AppHeader, which surfaces the avg pill on the Watchlist tab. Fav state doesn't affect the
// figures, so it decorates with a constant `false`.
export function useWatchlistSummary() {
  const instruments = useInstruments();
  const ids = useWatchIds();
  const rows = useMemo(() => decorateRows(ids, instruments, () => false), [ids, instruments]);
  return useMemo(() => {
    const n = rows.length;
    const avg = n ? rows.reduce((acc, r) => acc + r.chg, 0) / n : 0;
    const gainers = rows.filter((r) => r.up).length;
    return { n, avg, gainers, decliners: n - gainers, up: avg >= 0 };
  }, [rows]);
}
