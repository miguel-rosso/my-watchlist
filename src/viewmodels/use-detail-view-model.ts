import { useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import type { InstrumentType } from '@/models/domain/instrument';
import { aboutFor } from '@/services/market/instruments-seed';
import { useAlertFor } from '@/state/hooks/use-alerts';
import { useFavoritesActions, useIsFav } from '@/state/hooks/use-favorites';
import { useFlash, useInstrument } from '@/state/hooks/use-market';
import { useChartType, useRange, useUiActions } from '@/state/hooks/use-ui';
import { useIsWatched, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { changePct, statRows } from '@/utils/format';

const TYPE_LABEL: Record<InstrumentType, keyof ReturnType<typeof useStrings>['t']> = {
  crypto: 'tCrypto',
  stock: 'tEquity',
  forex: 'tForex',
  commodity: 'tCommodity',
  index: 'tIndex',
};

// ViewModel de detalle: resuelve el instrumento por id y deriva serie (por rango),
// stats, copy "about", etiquetas de tipo/mercado y estado de fav/watch/alerta.
export function useDetailViewModel(id: string) {
  const instrument = useInstrument(id);
  const flash = useFlash();
  const isFav = useIsFav(id);
  const isWatched = useIsWatched(id);
  const alert = useAlertFor(id);
  const range = useRange();
  const chartType = useChartType();
  const { t, locale, lang } = useStrings();

  const { setRange, setChartType, openAlertSheet } = useUiActions();
  const { toggleFav } = useFavoritesActions();
  const { toggleWatch } = useWatchlistActions();

  const chg = instrument ? changePct(instrument) : 0;
  const series = instrument ? instrument.history[range] : [];
  const about = instrument ? aboutFor(instrument) : '';
  const typeLabel = instrument ? t[TYPE_LABEL[instrument.type]] : '';
  const openLabel = instrument
    ? instrument.type === 'crypto'
      ? t.market24
      : instrument.type === 'forex'
        ? t.fxOpen
        : t.marketOpen
    : '';

  const stats = useMemo(
    () =>
      instrument
        ? statRows(instrument, {
            open: t.open,
            dayHigh: t.dayHigh,
            dayLow: t.dayLow,
            wHigh: t.wHigh,
            wLow: t.wLow,
            volume: t.volume,
          })
        : [],
    [instrument, t],
  );

  return {
    t,
    locale,
    lang,
    instrument,
    chg,
    up: chg >= 0,
    series,
    range,
    chartType,
    isFav,
    isWatched,
    alert,
    flashDir: flash[id],
    about,
    typeLabel,
    openLabel,
    stats,
    setRange,
    setChartType,
    openAlertSheet,
    toggleFav,
    toggleWatch,
  };
}
