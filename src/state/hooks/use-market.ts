import type { Instrument } from '@/models/domain/instrument';
import { useStore } from '../store';

// Atomic hooks for the `market` slice.
export const useInstruments = () => useStore((s) => s.market.instruments);
export const useStatus = () => useStore((s) => s.market.status);
export const useConn = () => useStore((s) => s.market.conn);
export const useRefreshing = () => useStore((s) => s.market.refreshing);
export const useMarketActions = () => useStore((s) => s.marketActions);

/**
 * Flash direction for ONE instrument (primitive 'up'|'down'|undefined). Subscribing each
 * row to ITS id avoids tick/flashClear re-rendering the whole list: only rows whose flash
 * changed re-render. Replaces the old `useFlash()` (full map), which tied the VM's row
 * derivation to the global flash.
 */
export const useFlashDir = (id: string | null | undefined): 'up' | 'down' | undefined =>
  useStore((s) => (id ? s.market.flash[id] : undefined));

/** A single instrument by id (stable reference unless its price changes). */
export const useInstrument = (id: string | null | undefined): Instrument | undefined =>
  useStore((s) => (id ? s.market.instruments.find((x) => x.id === id) : undefined));
