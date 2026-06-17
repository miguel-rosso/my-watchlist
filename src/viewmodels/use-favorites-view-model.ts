import { useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import { useFavIds, useFavoritesActions } from '@/state/hooks/use-favorites';
import { useConn, useInstruments, useMarketActions, useStatus } from '@/state/hooks/use-market';
import { useUiActions } from '@/state/hooks/use-ui';
import { decorateRows } from '@/utils/instrument-display';

// Favorites ViewModel: decorated rows in favIds order (always isFav=true). Status and retry
// mirror the market slice so the view can gate on loading/error before rendering rows.
export function useFavoritesViewModel() {
  const instruments = useInstruments();
  const favIds = useFavIds();
  const { t, locale } = useStrings();
  const { toggleFav, reorder } = useFavoritesActions();
  const { openPeek } = useUiActions();
  const status = useStatus();
  const conn = useConn();
  const { loadData } = useMarketActions();

  const rows = useMemo(() => decorateRows(favIds, instruments, () => true), [favIds, instruments]);

  return { t, locale, rows, toggleFav, reorder, openPeek, status, conn, retry: () => loadData(true) };
}
