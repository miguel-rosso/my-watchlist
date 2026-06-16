/**
 * Market data layer — the seam to a real backend. Keep these two signatures and
 * swap the bodies for REST/WebSocket:
 *   getInstruments(): Promise<Instrument[]>
 *   subscribe(onTick): () => void   // returns an unsubscribe fn
 *
 * The mock simulates the prototype's feel (reproduce these even against a real
 * backend — they are part of the UX): a 700–1250ms fetch that fails ~16% of the
 * time, a 5s tick that drifts each price ±0.2%, and a connection that flips to
 * "reconnecting" periodically.
 */
import type { Instrument } from '@/models/domain/instrument';
import { buildInstruments } from './instruments-seed';

export interface MarketApi {
  getInstruments(): Promise<Instrument[]>;
  subscribe(onTick: () => void): () => void;
}

export function createMockApi(failRate = 0.16): MarketApi {
  return {
    getInstruments() {
      return new Promise<Instrument[]>((resolve, reject) => {
        setTimeout(
          () => {
            if (Math.random() < failRate) reject(new Error('Network request failed'));
            else resolve(buildInstruments());
          },
          700 + Math.random() * 550,
        );
      });
    },
    subscribe(onTick) {
      const t = setInterval(onTick, 5000);
      return () => clearInterval(t);
    },
  };
}

/** Apply one simulated tick: drift each price ±0.2%, shift the sparkline. */
export function applyTick(list: Instrument[]): {
  list: Instrument[];
  flash: Record<string, 'up' | 'down'>;
} {
  const flash: Record<string, 'up' | 'down'> = {};
  const next = list.map((x) => {
    const d = (Math.random() - 0.5) * 0.004; // ±0.2%
    const np = x.price * (1 + d);
    flash[x.id] = np >= x.price ? 'up' : 'down';
    return { ...x, price: np, spark: x.spark.slice(1).concat(np) };
  });
  return { list: next, flash };
}

/*
 * REAL BACKEND EXAMPLE (delete the mock, keep the shape):
 *
 * export function createHttpApi(baseUrl: string): MarketApi {
 *   return {
 *     getInstruments: () => fetch(`${baseUrl}/instruments`).then((r) => r.json()),
 *     subscribe(onTick) {
 *       const ws = new WebSocket(`${baseUrl.replace('http', 'ws')}/stream`);
 *       ws.onmessage = onTick;
 *       return () => ws.close();
 *     },
 *   };
 * }
 */
