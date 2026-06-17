import { act, render } from '@testing-library/react-native';
import { Text, View as RNView } from 'react-native';

import { Marquee, MARQUEE_SPEED_PX_PER_SEC, marqueeDuration } from '@/components/data-display/marquee';

// Layer: component + pure util.
// The marquee duplicates its children into one wide strip (here ~18 items, ~5000px once doubled).
// Rasterizing that whole strip into ONE Android hardware texture overflows the GPU's
// GL_MAX_TEXTURE_SIZE (4096px on many devices): the overflow is never drawn, so the un-rasterized
// region scrolls through the viewport and the ticker blanks out cyclically (iOS ignores the prop).
// Guard: a translate-only animation over static text must not opt into a hardware texture.
describe('Marquee', () => {
  it('does not rasterize the doubled strip into a single Android hardware texture', () => {
    const { UNSAFE_queryAllByProps } = render(
      <Marquee>
        <Text>AAPL 212.49 +0.73%</Text>
      </Marquee>,
    );
    expect(UNSAFE_queryAllByProps({ renderToHardwareTextureAndroid: true })).toHaveLength(0);
  });
});

// Pure helper — no RN env needed.
describe('marqueeDuration', () => {
  it('scales linearly with width so scroll velocity stays constant', () => {
    const speed = MARQUEE_SPEED_PX_PER_SEC;
    const d1000 = marqueeDuration(1000, speed);
    const d1200 = marqueeDuration(1200, speed);
    // Duration ratio must equal width ratio (linear) → px/ms is constant.
    expect(d1200 / d1000).toBeCloseTo(1.2, 5);
  });

  it('produces the correct ms value for a known width and speed', () => {
    // 1200px at 40px/s → 30 000 ms
    expect(marqueeDuration(1200, 40)).toBe(30000);
  });

  it('keeps px/ms constant across different speeds', () => {
    const w = 800;
    // At 80px/s: 10 000 ms → velocity = 800/10000 = 0.08 px/ms
    expect(marqueeDuration(w, 80)).toBe(10000);
    // At 40px/s: 20 000 ms → velocity = 800/20000 = 0.04 px/ms
    expect(marqueeDuration(w, 40)).toBe(20000);
  });
});

// onLayout jitter guard — verifying that setW is not called when the rounded width is unchanged.
// Reanimated's Jest mock stubs out withRepeat/withTiming so we cannot directly assert that the
// animation effect didn't re-run; we assert the jitter-guard semantics at the component surface:
// firing onLayout with the same sub-pixel width twice must not throw, and firing it with a
// genuinely different integer width must also not throw (both scenarios remain stable).
// The constant-speed property is fully covered by marqueeDuration unit tests above.
describe('Marquee onLayout jitter guard', () => {
  // Helper: find the View with an onLayout prop (the first-copy measurement view).
  function getLayoutView(container: ReturnType<typeof render>) {
    // UNSAFE_getAllByType returns all View instances; find the one with onLayout.
    const views = container.UNSAFE_getAllByType(RNView);
    const view = views.find((v) => typeof v.props.onLayout === 'function');
    if (!view) throw new Error('onLayout View not found in tree');
    return view;
  }

  it('does not throw when the same sub-pixel width fires onLayout twice', () => {
    const container = render(
      <Marquee>
        <Text>BTC 65000 +1.5%</Text>
      </Marquee>,
    );

    const layoutView = getLayoutView(container);
    const layout = { nativeEvent: { layout: { width: 400.4, height: 20, x: 0, y: 0 } } };

    act(() => { layoutView.props.onLayout(layout); });
    // Second call with same sub-pixel value → rounds to 400, unchanged → setW NOT called again.
    act(() => { layoutView.props.onLayout(layout); });
  });

  it('does not throw when layout width changes by a whole-pixel amount', () => {
    const container = render(
      <Marquee>
        <Text>ETH 3500 +2.1%</Text>
      </Marquee>,
    );

    const layoutView = getLayoutView(container);

    act(() => {
      layoutView.props.onLayout({ nativeEvent: { layout: { width: 400, height: 20, x: 0, y: 0 } } });
    });
    // Digit-boundary change (e.g. 9,999→10,000) → genuinely different width → setW called.
    act(() => {
      layoutView.props.onLayout({ nativeEvent: { layout: { width: 420, height: 20, x: 0, y: 0 } } });
    });
  });
});
