import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';

import { assetGradient, fonts } from '@/theme/tokens';

// The round instrument badge. RN has no `inset` box-shadow, so inset + gloss is faked with two
// overlays (bottom-inner dark gradient + top white ellipse). A clipped view can't also cast an outer
// shadow, so it's split: outer wrapper carries the shadow, inner clipped child holds the gradient.
// `elevated` adds the drop shadow (iOS) / elevation (Android). OFF by default: a real shadow on every
// list-row badge composites each frame on Android (×N rows) for a barely-visible 42px shadow. Focal
// single-instance avatars (detail/peek) pass it.
export function Avatar({
  id,
  mono,
  size = 42,
  elevated = false,
  logoUrl,
}: {
  id: string;
  mono: string;
  size?: number;
  elevated?: boolean;
  logoUrl?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  // In a virtualized list a recycled cell can carry a stale imgFailed=true from a prior instrument.
  // Reset render-time (not in an effect) when the URL changes so the new logo gets a fresh attempt.
  const [prevLogoUrl, setPrevLogoUrl] = useState(logoUrl);
  if (logoUrl !== prevLogoUrl) {
    setPrevLogoUrl(logoUrl);
    setImgFailed(false);
  }
  const showImage = Boolean(logoUrl) && !imgFailed;
  const g = assetGradient(id);
  // Prototype uses fixed (not proportional) values per instance: rows at 42 (mono 10.5px, shadow
  // 0 2px 7px .45), detail hero at 52 (mono 12px, 0 3px 9px .5).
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

        {showImage ? (
          <Image
            testID="avatar-image"
            source={{ uri: logoUrl }}
            onError={() => setImgFailed(true)}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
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
        )}
      </View>
    </View>
  );
}
