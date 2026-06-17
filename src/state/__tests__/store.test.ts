import { mergePersisted, partialize, useStore } from '@/state/store';
import type { RootState } from '@/state/types';

// Session persistence lives in two pure functions (partialize / mergePersisted).
// We test them in isolation to pin the contract: `screen` persists, `hydrated` does not.
const base = () => useStore.getState() as RootState;

describe('store — session persistence', () => {
  it('partialize includes session.screen but NEVER hydrated', () => {
    const state = { ...base(), session: { screen: 'app', hydrated: true } } as RootState;
    const p = partialize(state);
    expect(p.session).toEqual({ screen: 'app' });
    expect('hydrated' in p.session).toBe(false);
  });

  it('merge restores screen and keeps hydrated false (middleware sets it)', () => {
    const current = { ...base(), session: { screen: 'login', hydrated: false } } as RootState;
    const merged = mergePersisted({ session: { screen: 'app' } }, current);
    expect(merged.session).toEqual({ screen: 'app', hydrated: false });
  });

  it('merge tolerates old storage without a session key (default login stays)', () => {
    const current = { ...base(), session: { screen: 'login', hydrated: false } } as RootState;
    const merged = mergePersisted({ favorites: { ids: ['btc'] } }, current);
    expect(merged.session).toEqual({ screen: 'login', hydrated: false });
    expect(merged.favorites.ids).toEqual(['btc']);
  });
});
