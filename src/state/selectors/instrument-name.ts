import type { RootState } from '@/state/types';

// Cross-slice lookup: an instrument's display name by id ('' if not found). Shared by the
// watchlist / favorites / alerts slices for their toast/undo copy.
export const nameOf = (s: RootState, id: string) => s.market.instruments.find((x) => x.id === id)?.name ?? '';
