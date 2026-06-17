import { act } from '@testing-library/react-native';

import { useStore } from '@/state/store';
import { uiInitialState } from '@/state/slices/ui.slice';

// Layer: Zustand slice. Drive actions via getState(); reset the singleton in beforeEach.
describe('ui slice — cat', () => {
  beforeEach(() => {
    useStore.setState(uiInitialState);
  });

  it('defaults the category to "all"', () => {
    expect(useStore.getState().ui.cat).toBe('all');
  });

  it('setCat stores a crypto category', () => {
    act(() => {
      useStore.getState().uiActions.setCat('defi');
    });
    expect(useStore.getState().ui.cat).toBe('defi');
  });

  it('cycles through every crypto category', () => {
    for (const c of ['layer1', 'defi', 'stablecoin', 'meme', 'all'] as const) {
      act(() => {
        useStore.getState().uiActions.setCat(c);
      });
      expect(useStore.getState().ui.cat).toBe(c);
    }
  });
});
