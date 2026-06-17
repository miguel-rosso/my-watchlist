import { Check, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import type { Strings } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';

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
          <Check size={13} color={colors.onSurfaceMuted} strokeWidth={2.8} />
        ) : (
          <Plus size={13} color={colors.primary} strokeWidth={2.6} />
        )}
        <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.24, color: added ? colors.onSurfaceMuted : colors.primary }}>
          {added ? t.added : t.add}
        </Text>
      </Animated.View>
    </Pressable>
  );
}
