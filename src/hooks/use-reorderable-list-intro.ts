import { useEffect, useState } from 'react';
import { FadeInDown } from 'react-native-reanimated';

// Staggered first-mount entrance for reorderable lists (watchlist, favorites).
// Gate the stagger to the initial mount only — virtualized rows mount lazily on
// scroll, so without the gate the entrance would re-fire as you scroll. `entering(i)`
// returns the per-row FadeInDown for the first 14 rows until the intro settles (~720ms).
export function useReorderableListIntro() {
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setIntroDone(true), 720);
    return () => clearTimeout(id);
  }, []);

  const entering = (i: number) => (!introDone && i < 14 ? FadeInDown.duration(480).delay(i * 40) : undefined);
  return { introDone, entering };
}
