import type { StateCreator } from 'zustand';

import type { Instrument } from '@/models/domain/instrument';
import { applyTick, createMockApi, type MarketApi } from '@/services/market/market-api';
import type { RootState } from '../types';

// The feed: live instruments + loading/connection states. Keeps the prototype's
// logic (loadData/refresh/tick/startFeed) split across state and actions.
export type Status = 'idle' | 'loading' | 'ready' | 'error';
export type Conn = 'live' | 'recon';

export interface MarketSlice {
  market: {
    instruments: Instrument[];
    status: Status;
    conn: Conn;
    refreshing: boolean;
    /** Direction of the last tick per id (for the green/red 750ms flash). */
    flash: Record<string, 'up' | 'down'>;
  };
  marketActions: {
    loadData: (force?: boolean) => void;
    refresh: () => void;
    tick: () => void;
    startFeed: () => void;
    stopFeed: () => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  MarketSlice
>;

export const marketInitialState: Pick<MarketSlice, 'market'> = {
  market: { instruments: [], status: 'idle', conn: 'live', refreshing: false, flash: {} },
};

// Feed plumbing OUTSIDE the store: timers and handles aren't serializable and must
// not trigger re-renders. Mirrors the prototype's module-level `api`/`unsub`.
let api: MarketApi = createMockApi();
let unsub: (() => void) | null = null;
let flashTimer: ReturnType<typeof setTimeout> | null = null;
let connTimer: ReturnType<typeof setTimeout> | null = null;

const RECON_EVERY = () => 24000 + Math.random() * 16000; // every 24–40s
const RECON_FOR = 2600; // lasts 2.6s

export const createMarketSlice: SliceCreator = (set, get) => ({
  ...marketInitialState,
  marketActions: {
    loadData(force) {
      if (force) api = createMockApi(0); // retry: force success (no simulated failure)
      set((s) => ({ market: { ...s.market, status: 'loading' } }), false, 'market/loadData');
      api
        .getInstruments()
        .then((list) => {
          set((s) => ({ market: { ...s.market, status: 'ready', instruments: list } }), false, 'market/loaded');
          get().marketActions.startFeed();
        })
        .catch(() => set((s) => ({ market: { ...s.market, status: 'error' } }), false, 'market/error'));
    },

    refresh() {
      const m = get().market;
      if (m.refreshing || m.status !== 'ready') return;
      set((s) => ({ market: { ...s.market, refreshing: true } }), false, 'market/refresh');
      api
        .getInstruments()
        .then((list) => {
          const byId = Object.fromEntries(list.map((x) => [x.id, x]));
          set(
            (s) => ({
              market: {
                ...s.market,
                refreshing: false,
                instruments: s.market.instruments.map((o) =>
                  byId[o.id] ? { ...o, price: byId[o.id].price, spark: byId[o.id].spark } : o,
                ),
              },
            }),
            false,
            'market/refreshed',
          );
        })
        .catch(() => set((s) => ({ market: { ...s.market, refreshing: false } }), false, 'market/refreshError'));
    },

    tick() {
      set(
        (s) => {
          const { list, flash } = applyTick(s.market.instruments);
          return { market: { ...s.market, instruments: list, flash } };
        },
        false,
        'market/tick',
      );
      if (flashTimer) clearTimeout(flashTimer);
      flashTimer = setTimeout(
        () => set((s) => ({ market: { ...s.market, flash: {} } }), false, 'market/flashClear'),
        750,
      );
    },

    startFeed() {
      unsub?.();
      unsub = api.subscribe(() => {
        const s = get();
        if (s.market.conn === 'live' && s.market.status === 'ready' && !s.market.refreshing) {
          s.marketActions.tick();
        }
      });
      // Connection simulation: drops to "reconnecting" for 2.6s every 24–40s.
      const schedule = () => {
        connTimer = setTimeout(() => {
          set((s) => ({ market: { ...s.market, conn: 'recon' } }), false, 'market/recon');
          connTimer = setTimeout(() => {
            set((s) => ({ market: { ...s.market, conn: 'live' } }), false, 'market/live');
            schedule();
          }, RECON_FOR);
        }, RECON_EVERY());
      };
      schedule();
    },

    stopFeed() {
      unsub?.();
      unsub = null;
      if (flashTimer) {
        clearTimeout(flashTimer);
        flashTimer = null;
      }
      if (connTimer) {
        clearTimeout(connTimer);
        connTimer = null;
      }
    },
  },
});
