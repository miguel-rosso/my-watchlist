import { useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import type { DecoratedInstrument, Instrument } from '@/models/domain/instrument';
import { useFavIds, useFavoritesActions } from '@/state/hooks/use-favorites';
import { useFlash, useInstruments } from '@/state/hooks/use-market';
import { useUiActions } from '@/state/hooks/use-ui';
import { changePct } from '@/utils/format';

// ViewModel de favoritos: filas decoradas en el orden de favIds (siempre isFav=true).
export function useFavoritesViewModel() {
  const instruments = useInstruments();
  const favIds = useFavIds();
  const flash = useFlash();
  const { t, locale } = useStrings();
  const { toggleFav, reorder } = useFavoritesActions();
  const { openPeek } = useUiActions();

  const byId = useMemo(() => new Map<string, Instrument>(instruments.map((x) => [x.id, x])), [instruments]);

  const rows = useMemo<DecoratedInstrument[]>(
    () =>
      favIds
        .map((id) => byId.get(id))
        .filter((x): x is Instrument => Boolean(x))
        .map((x) => {
          const chg = changePct(x);
          return { ...x, chg, up: chg >= 0, isFav: true, flash: flash[x.id] };
        }),
    [favIds, byId, flash],
  );

  return { t, locale, rows, toggleFav, reorder, openPeek };
}
