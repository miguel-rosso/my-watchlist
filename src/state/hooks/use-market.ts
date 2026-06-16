import type { Instrument } from '@/models/domain/instrument';
import { useStore } from '../store';

// Hooks atómicos del slice `market`.
export const useInstruments = () => useStore((s) => s.market.instruments);
export const useStatus = () => useStore((s) => s.market.status);
export const useConn = () => useStore((s) => s.market.conn);
export const useRefreshing = () => useStore((s) => s.market.refreshing);
export const useMarketActions = () => useStore((s) => s.marketActions);

/**
 * Dirección del flash para UN instrumento (primitivo 'up'|'down'|undefined). Que cada
 * fila se suscriba a SU id evita que el tick/flashClear re-renderice toda la lista:
 * solo re-renderizan las filas cuyo flash cambió. Reemplaza al antiguo `useFlash()`
 * (mapa completo), que ataba la derivación de filas del VM al flash global.
 */
export const useFlashDir = (id: string | null | undefined): 'up' | 'down' | undefined =>
  useStore((s) => (id ? s.market.flash[id] : undefined));

/** Un instrumento por id (referencia estable salvo que cambie su precio). */
export const useInstrument = (id: string | null | undefined): Instrument | undefined =>
  useStore((s) => (id ? s.market.instruments.find((x) => x.id === id) : undefined));
