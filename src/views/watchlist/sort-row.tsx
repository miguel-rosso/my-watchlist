import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown, GripVertical } from 'lucide-react-native';
import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

export type SortKey = 'change' | 'price' | 'name';

export function SortRow({
  sort,
  sortDir,
  t,
  onSort,
  reorderMode,
  onCustom,
}: {
  sort: SortKey | null;
  sortDir: 'asc' | 'desc';
  t: Strings;
  onSort: (k: SortKey) => void;
  reorderMode: boolean;
  onCustom: () => void;
}) {
  const colors = useThemeColors();
  const opts: { key: SortKey; label: string }[] = [
    { key: 'change', label: t.sChange },
    { key: 'price', label: t.sPrice },
    { key: 'name', label: t.sName },
  ];
  return (
    <View style={{ marginTop: 18 }}>
      {/* Horizontal scroll so the pills never overflow on narrow screens. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, alignItems: 'center', paddingRight: 6 }}>
        {/* Group-by chips share one rest/selected language (WhatsApp-style): every pill is outlined
            at rest, the chosen one fills with the brand gold. Custom adds a 3rd tier for drag mode. */}
        <CustomPill label={t.custom} selected={sort === null} editing={reorderMode} onPress={onCustom} />
        {opts.map((o) => {
          const active = sort === o.key;
          return (
            <PressableScale
              key={o.key}
              onPress={() => onSort(o.key)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingVertical: 7,
                paddingHorizontal: 13,
                borderRadius: 10,
                borderWidth: 1,
                backgroundColor: active ? colors.primary : 'transparent',
                borderColor: active ? colors.primary : colors.border,
              }}
            >
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: active ? colors.onPrimary : colors.onSurfaceMuted }}>
                {o.label}
              </Text>
              {active ? <SortChevron dir={sortDir} color={colors.onPrimary} /> : null}
            </PressableScale>
          );
        })}
      </ScrollView>

      {/* While editing: drag hint + explicit Done button (the gold Custom pill also toggles off,
          but Done makes the exit discoverable). */}
      {reorderMode ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10, paddingHorizontal: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
            <GripVertical size={13} color={colors.primary} strokeWidth={2} />
            <Text numberOfLines={1} style={{ fontFamily: fonts.manrope.medium, fontSize: 12, color: colors.onSurfaceFaint }}>{t.dragHint}</Text>
          </View>
          <PressableScale
            onPress={onCustom}
            style={{ paddingVertical: 6, paddingHorizontal: 15, borderRadius: 9, backgroundColor: colors.primary }}
          >
            <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 12, color: colors.onPrimary }}>{t.done}</Text>
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

// The "Custom" pill — manual/drag order, in three clearly distinct tiers:
//   • editing (drag mode ON)            → a live action: gold gradient + pulsing halo + bobbing grip
//   • selected, not editing (after Done) → solid gold fill, calm, like every other selected chip
//   • unselected (a sort field active)   → outlined, like every other resting chip
// editing branches to its own component because its looping animations need unconditional hooks.
function CustomPill({ label, selected, editing, onPress }: { label: string; selected: boolean; editing: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  if (editing) return <CustomPillEditing label={label} onPress={onPress} />;
  // Resting tiers: filled gold (selected) reads on onPrimary; outlined uses muted on-surface text.
  const fg = selected ? colors.onPrimary : colors.onSurfaceMuted;
  return (
    <PressableScale
      onPress={onPress}
      style={{
        borderRadius: 10,
        borderWidth: 1,
        backgroundColor: selected ? colors.primary : 'transparent',
        borderColor: selected ? colors.primary : colors.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7, paddingHorizontal: 13 }}>
        <GripVertical size={13} color={fg} strokeWidth={2.2} />
        <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: fg }}>{label}</Text>
      </View>
    </PressableScale>
  );
}

// The active "reordering" state: not just a selection but an ongoing action. Two intentional layers
// sell it as live — a warm halo that breathes, plus a ring that emanates from the pill edge and
// fades outward (radar-style). The grip travels visibly. It all loops until Done (or the pill) is tapped.
function CustomPillEditing({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useThemeColors();
  const breathe = useSharedValue(0); // 0↔1 reversing — the slow warm pulse behind the pill
  const ring = useSharedValue(0);    // 0→1 one-shot looped — each cycle spawns one emanating ring
  const bob = useSharedValue(0);     // 0↔1 reversing — the grip's vertical travel
  useEffect(() => {
    breathe.set(withRepeat(withTiming(1, { duration: 1400 }), -1, true));
    ring.set(withRepeat(withTiming(1, { duration: 1500 }), -1, false));
    bob.set(withRepeat(withTiming(1, { duration: 560 }), -1, true));
  }, [breathe, ring, bob]);
  // Halo: soft gold fill that swells and brightens. Ring: starts hugging the border at full opacity,
  // grows ~22% and fades to nothing — a clean pulse with no visible snap (it's invisible on reset).
  const haloStyle = useAnimatedStyle(() => ({ opacity: 0.35 + breathe.get() * 0.4, transform: [{ scale: 1 + breathe.get() * 0.05 }] }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: (1 - ring.get()) * 0.7, transform: [{ scale: 1 + ring.get() * 0.22 }] }));
  const gripStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (bob.get() - 0.5) * 5 }] }));
  return (
    <View style={{ position: 'relative' }}>
      {/* Both layers sit behind the pill (rendered first) with pointerEvents off so taps pass through. */}
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: -6, left: -6, right: -6, bottom: -6, borderRadius: 16, backgroundColor: colors.primaryGlow }, haloStyle]}
      />
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 10, borderWidth: 1.5, borderColor: colors.primary }, ringStyle]}
      />
      <PressableScale onPress={onPress} style={{ borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: colors.primary }}>
        <LinearGradient colors={[colors.goldLight, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7, paddingHorizontal: 13 }}>
            <Animated.View style={gripStyle}>
              <GripVertical size={13} color={colors.onPrimary} strokeWidth={2.2} />
            </Animated.View>
            <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: colors.onPrimary }}>{label}</Text>
          </View>
        </LinearGradient>
      </PressableScale>
    </View>
  );
}

function SortChevron({ dir, color }: { dir: 'asc' | 'desc'; color: string }) {
  const r = useSharedValue(dir === 'desc' ? 0 : 180);
  useEffect(() => {
    r.set(withTiming(dir === 'desc' ? 0 : 180, { duration: 200 }));
  }, [dir, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.get()}deg` }] }));
  return (
    <Animated.View style={style}>
      <ChevronDown size={14} color={color} strokeWidth={2} />
    </Animated.View>
  );
}
