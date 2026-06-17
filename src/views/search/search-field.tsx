import { Search as SearchIcon, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

export function SearchField({ value, onChange, t }: { value: string; onChange: (v: string) => void; t: Strings }) {
  const colors = useThemeColors();
  return (
    <View
      style={{
        height: 50,
        borderRadius: 14,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        gap: 10,
        marginTop: 14,
      }}
    >
      <SearchIcon size={18} color={colors.onSurfaceFaint} strokeWidth={1.8} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={t.searchPh}
        placeholderTextColor={colors.onSurfaceDim}
        autoCapitalize="none"
        autoCorrect={false}
        style={{ flex: 1, fontFamily: fonts.manrope.regular, fontSize: 15.5, color: colors.onSurface }}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChange('')}
          hitSlop={8}
          style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainer }}
        >
          <X size={11} color={colors.onSurfaceMuted} strokeWidth={2.4} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function ToggleButton({ active, onPress, children }: { active: boolean; onPress: () => void; children: ReactNode }) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      style={{ width: 30, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.surfaceContainer : 'transparent' }}
    >
      {children}
    </PressableScale>
  );
}

// Filled 4-square glyph for the map-view toggle (lucide LayoutGrid is stroke-only).
export function GridGlyph({ size = 14, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={3} width={8.5} height={8.5} rx={1.5} fill={color} />
      <Rect x={12.5} y={3} width={8.5} height={8.5} rx={1.5} fill={color} />
      <Rect x={3} y={12.5} width={8.5} height={8.5} rx={1.5} fill={color} />
      <Rect x={12.5} y={12.5} width={8.5} height={8.5} rx={1.5} fill={color} />
    </Svg>
  );
}
