import { Bell, Plus, ScanFace, Star, Trash2 } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useToast } from '@/state/hooks/use-ui';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { GlassBar } from '@/components/layout/glass-bar';
import type { ToastKind } from '@/state/slices/ui.slice';

// Bottom-center frosted pill, fired on add/remove/favorite/alert. The store owns the
// 2.1s lifetime; this just renders the current toast and animates it in. Keyed by
// content so each new toast replays the entrance.
function iconFor(kind: ToastKind, accent: string, size = 17) {
  switch (kind) {
    case 'add':
      return <Plus size={size} color={accent} />;
    case 'remove':
      return <Trash2 size={size} color={accent} />;
    case 'fav':
      return <Star size={size} color={accent} fill={accent} />;
    case 'favoff':
      return <Star size={size} color={accent} />;
    case 'alert':
      return <Bell size={size} color={accent} />;
    case 'faceid':
      return <ScanFace size={size} color={accent} />;
  }
}

export function Toast() {
  const toast = useToast();
  if (!toast) return null;
  return <ToastPill key={`${toast.kind}:${toast.title}:${toast.sub}`} kind={toast.kind} title={toast.title} sub={toast.sub} />;
}

function ToastPill({ kind, title, sub }: { kind: ToastKind; title: string; sub: string }) {
  const colors = useThemeColors();
  const negative = kind === 'remove' || kind === 'favoff';
  const accent = negative ? colors.error : colors.primary;
  const chipBg = negative ? colors.errorContainer : colors.primaryContainer;

  const o = useSharedValue(0);
  useEffect(() => {
    o.set(withTiming(1, { duration: 180 }));
  }, [o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.get(), transform: [{ translateY: (1 - o.get()) * 18 }] }));

  return (
    <Animated.View style={[styles.holder, anim]} pointerEvents="none">
      <GlassBar blur={18} style={[styles.pill, { borderColor: 'rgba(255,255,255,0.09)' }]}>
        <View style={[styles.chip, { backgroundColor: chipBg }]}>{iconFor(kind, accent)}</View>
        <View style={{ flexShrink: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.bold, fontSize: 13.5, letterSpacing: -0.13, color: colors.onSurface }}>
            {title}
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: fonts.manrope.medium, fontSize: 12, color: colors.onSurfaceMuted }}>
            {sub}
          </Text>
        </View>
      </GlassBar>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  holder: { position: 'absolute', bottom: 112, alignSelf: 'center', zIndex: 60 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 212,
    maxWidth: 300,
    paddingVertical: 11,
    paddingRight: 18,
    paddingLeft: 11,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chip: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
