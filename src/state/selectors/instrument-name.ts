import type { RootState } from '@/state/types';

// Cross-slice lookup: instrument display name by id ('' if not found). Used by watchlist/favorites/alerts toast copy.
export const nameOf = (s: RootState, id: string) => s.market.instruments.find((x) => x.id === id)?.name ?? '';
