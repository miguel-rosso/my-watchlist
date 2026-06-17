import { useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import { useFavIds, useFavoritesActions } from '@/state/hooks/use-favorites';
import { useInstruments } from '@/state/hooks/use-market';
import { useUiActions } from '@/state/hooks/use-ui';
import { decorateRows } from '@/utils/instrument-display';

// Favorites ViewModel: decorated rows in favIds order (always isFav=true).
export function useFavoritesViewModel() {
  const instruments = useInstruments();
  const favIds = useFavIds();
  const { t, locale } = useStrings();
  const { toggleFav, reorder } = useFavoritesActions();
  const { openPeek } = useUiActions();

  const rows = useMemo(() => decorateRows(favIds, instruments, () => true), [favIds, instruments]);

  return { t, locale, rows, toggleFav, reorder, openPeek };
}
