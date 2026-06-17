import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown, GripVertical } from 'lucide-react-native';
import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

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
        {/* Custom has 3 tiers: editing (just pressed) = full gold; selected-not-editing (after
            Done) = subtle, like active pills but gold-accented; unselected = neutral. */}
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
                gap: 4,
                paddingVertical: 7,
                paddingHorizontal: 12,
                borderRadius: 10,
                backgroundColor: active ? colors.surfaceContainer : 'transparent',
                borderWidth: 1,
                borderColor: active ? colors.border : 'transparent',
              }}
            >
              <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: active ? colors.onSurface : colors.onSurfaceFaint }}>
                {o.label}
              </Text>
              {active ? <SortChevron dir={sortDir} color={colors.onSurface} /> : null}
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

// The "Custom" pill — manual/drag order, in three tiers:
//   • editing (just pressed, drag on)    → full gold gradient fill (the app's CTA gold)
//   • selected, not editing (after Done) → subtle: active-sort-pill fill, gold-accented text/icon
//   • unselected (a sort field active)   → neutral, like the other inactive pills
function CustomPill({ label, selected, editing, onPress }: { label: string; selected: boolean; editing: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  // primaryStrong is the AA-legible gold for text/icons on a surface (vs the gradient's onPrimary).
  const fg = editing ? colors.onPrimary : selected ? colors.primaryStrong : colors.onSurfaceFaint;
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7, paddingHorizontal: 13 }}>
      <GripVertical size={13} color={fg} strokeWidth={2.2} />
      <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 12.5, color: fg }}>{label}</Text>
    </View>
  );

  if (editing) {
    return (
      <PressableScale onPress={onPress} style={{ borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: colors.primary }}>
        <LinearGradient colors={[colors.goldLight, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          {inner}
        </LinearGradient>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      style={{
        borderRadius: 10,
        borderWidth: 1,
        backgroundColor: selected ? colors.surfaceContainer : 'transparent',
        borderColor: selected ? colors.border : 'transparent',
      }}
    >
      {inner}
    </PressableScale>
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
