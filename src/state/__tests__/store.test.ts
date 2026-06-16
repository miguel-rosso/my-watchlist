import { mergePersisted, partialize, useStore } from '@/state/store';
import type { RootState } from '@/state/types';

// La persistencia de la sesión vive en dos funciones puras (partialize / mergePersisted).
// Las probamos en aislamiento para fijar el contrato: `screen` persiste, `hydrated` no.
const base = () => useStore.getState() as RootState;

describe('store — persistencia de sesión', () => {
  it('partialize incluye session.screen pero NUNCA hydrated', () => {
    const state = { ...base(), session: { screen: 'app', hydrated: true } } as RootState;
    const p = partialize(state);
    expect(p.session).toEqual({ screen: 'app' });
    expect('hydrated' in p.session).toBe(false);
  });

  it('merge restaura screen y mantiene hydrated en false (lo activa el middleware)', () => {
    const current = { ...base(), session: { screen: 'login', hydrated: false } } as RootState;
    const merged = mergePersisted({ session: { screen: 'app' } }, current);
    expect(merged.session).toEqual({ screen: 'app', hydrated: false });
  });

  it('merge tolera storage antiguo sin clave session (queda el default login)', () => {
    const current = { ...base(), session: { screen: 'login', hydrated: false } } as RootState;
    const merged = mergePersisted({ favorites: { ids: ['btc'] } }, current);
    expect(merged.session).toEqual({ screen: 'login', hydrated: false });
    expect(merged.favorites.ids).toEqual(['btc']);
  });
});
