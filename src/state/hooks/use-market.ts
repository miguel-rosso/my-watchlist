import type { Instrument } from '@/models/domain/instrument';
import { useStore } from '../store';

// Hooks atómicos del slice `market`.
export const useInstruments = () => useStore((s) => s.market.instruments);
export const useStatus = () => useStore((s) => s.market.status);
export const useConn = () => useStore((s) => s.market.conn);
export const useRefreshing = () => useStore((s) => s.market.refreshing);
export const useFlash = () => useStore((s) => s.market.flash);
export const useMarketActions = () => useStore((s) => s.marketActions);

/** Un instrumento por id (referencia estable salvo que cambie su precio). */
export const useInstrument = (id: string | null | undefined): Instrument | undefined =>
  useStore((s) => (id ? s.market.instruments.find((x) => x.id === id) : undefined));
