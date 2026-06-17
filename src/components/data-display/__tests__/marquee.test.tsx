import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Marquee } from '@/components/data-display/marquee';

// Layer: component. The marquee duplicates its children into one wide strip (here ~18 items, ~5000px
// once doubled). Rasterizing that whole strip into ONE Android hardware texture overflows the GPU's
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
