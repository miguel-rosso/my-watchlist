import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { assetGradient, fonts } from '@/theme/tokens';

// The round instrument badge. RN has no `inset` box-shadow, so the prototype's
// inset + gloss is faked with two overlays (bottom-inner dark gradient + top white
// ellipse). And a clipped view can't also cast an outer shadow, so it's split: an
// outer wrapper carries the shadow, an inner clipped child holds the gradient.
// `elevated` adds the drop shadow (iOS) / elevation (Android). OFF by default because
// a real shadow on every list-row badge is composited each frame on Android (×N rows)
// for a barely-visible 42px shadow. Focal single-instance avatars (detail/peek) pass it.
export function Avatar({ id, mono, size = 42, elevated = false }: { id: string; mono: string; size?: number; elevated?: boolean }) {
  const g = assetGradient(id);
  // The prototype uses fixed (not proportional) values per instance: rows render at 42
  // (mono 10.5px, drop shadow 0 2px 7px .45), the detail hero at 52 (mono 12px, 0 3px 9px .5).
  const hero = size >= 50;
  const fontSize = hero ? 12 : size * 0.25; // 42 → 10.5
  const glossTop = hero ? 4 : size * 0.07;
  const glossX = hero ? 10 : size * 0.19;
  const glossH = hero ? 11 : size * 0.21;

  return (
    <View
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: g[1] },
        elevated
          ? Platform.select({
              ios: {
                shadowColor: '#000',
                shadowOpacity: hero ? 0.5 : 0.45,
                shadowRadius: hero ? 9 : 7,
                shadowOffset: { width: 0, height: hero ? 3 : 2 },
              },
              android: { elevation: 4 },
            })
          : null,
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
            top: glossTop,
            left: glossX,
            right: glossX,
            height: glossH,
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
