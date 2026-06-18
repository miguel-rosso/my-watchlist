import { Check, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import type { Strings } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';

const labelStyle = { fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.24 } as const;
// Richer, more saturated gold for the selected state — the `gold-light` token is a pale champagne
// that reads washed-out here. Theme-agnostic (the gold language is the same in light/dark).
const GOLD_ADDED = '#EAB54A';

export function AddButton({ added, onPress, t }: { added: boolean; onPress: () => void; t: Strings }) {
  const colors = useThemeColors();
  const s = useSharedValue(1);
  useEffect(() => {
    if (added) s.set(withSequence(withTiming(1.12, { duration: 110 }), withTiming(1, { duration: 150 })));
  }, [added, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <Pressable
      onPress={() => {
        selectHaptic();
        onPress();
      }}
      hitSlop={6}
    >
      <Animated.View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingVertical: 7,
            paddingHorizontal: 13,
            borderRadius: 11,
            borderWidth: 1,
            borderColor: added ? 'transparent' : colors.primary,
            backgroundColor: added ? colors.primaryContainer : 'transparent',
          },
          anim,
        ]}
      >
        {added ? (
          <Check size={13} color={GOLD_ADDED} strokeWidth={2.8} />
        ) : (
          <Plus size={13} color={colors.primary} strokeWidth={2.6} />
        )}
        {/* Reserve the width of the longest label ("Added"/"Añadido") so the pill keeps a fixed width
            across states and never nudges the price next to it. The real label sits on top — absolute
            with only left/top set (never right) so its width is unconstrained and it can't wrap. */}
        <View>
          <Text numberOfLines={1} style={[labelStyle, { opacity: 0 }]}>
            {t.added}
          </Text>
          <Text
            numberOfLines={1}
            style={[labelStyle, { position: 'absolute', left: 0, top: 0 }, { color: added ? GOLD_ADDED : colors.primary }]}
          >
            {added ? t.added : t.add}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}
