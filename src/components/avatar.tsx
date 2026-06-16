import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { assetGradient, fonts } from '@/theme/tokens';

// The round instrument badge. RN has no `inset` box-shadow, so the prototype's
// inset + gloss is faked with two overlays (bottom-inner dark gradient + top white
// ellipse). And a clipped view can't also cast an outer shadow, so it's split: an
// outer wrapper carries the shadow, an inner clipped child holds the gradient.
export function Avatar({ id, mono, size = 42 }: { id: string; mono: string; size?: number }) {
  const g = assetGradient(id);
  const fontSize = size * 0.25; // 42 → ~10.5

  return (
    <View
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: g[1] },
        Platform.select({
          ios: { shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 7, shadowOffset: { width: 0, height: 2 } },
          android: { elevation: 4 },
        }),
      ]}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />

        {/* (1) inset-shadow fake: dark gradient hugging the bottom edge */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.35)']}
          start={{ x: 0.5, y: 0.55 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* (2) top gloss highlight (replaces the filter:blur white ellipse) */}
        <View
          style={{
            position: 'absolute',
            top: size * 0.07,
            left: size * 0.19,
            right: size * 0.19,
            height: size * 0.21,
            borderRadius: size,
            backgroundColor: 'rgba(255,255,255,0.3)',
          }}
          pointerEvents="none"
        />

        <Text
          style={{
            fontFamily: fonts.grotesk.bold,
            fontSize,
            color: '#fff',
            textShadowColor: 'rgba(0,0,0,0.4)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 2,
          }}
        >
          {mono}
        </Text>
      </View>
    </View>
  );
}
