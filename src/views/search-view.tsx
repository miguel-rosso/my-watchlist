import { useRouter } from 'expo-router';
import { Check, List, Plus, Search as SearchIcon, TrendingUp, X } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetRow } from '@/components/data-display/asset-row';
import { Heatmap } from '@/components/data-display/heatmap';
import { Segmented } from '@/components/ui/segmented';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { selectHaptic } from '@/utils/haptics';
import { useSearchViewModel } from '@/viewmodels/use-search-view-model';

export function SearchView() {
  const vm = useSearchViewModel();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, paddingBottom: layout.listBottomPad }}
      >
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface }}>{vm.t.search}</Text>

        <SearchField value={vm.query} onChange={vm.setQuery} t={vm.t} />

        <View style={{ marginTop: 13 }}>
          <Segmented
            variant="category"
            options={[
              { key: 'all', label: vm.t.all },
              { key: 'crypto', label: vm.t.crypto },
              { key: 'stock', label: vm.t.stocks },
              { key: 'forex', label: vm.t.forex },
            ]}
            value={vm.cat}
            onChange={(k) => vm.setCat(k as typeof vm.cat)}
          />
        </View>

        {vm.isSearching ? (
          vm.results.length > 0 ? (
            <View style={{ marginTop: 16 }}>
              {vm.results.map((row) => (
                <SearchRow
                  key={row.id}
                  item={row}
                  locale={vm.locale}
                  added={vm.isWatched(row.id)}
                  onOpen={() => router.push({ pathname: '/detail', params: { id: row.id } })}
                  onPeek={() => vm.openPeek(row.id)}
                  onToggle={() => vm.toggleWatch(row.id)}
                  t={vm.t}
                />
              ))}
            </View>
          ) : (
            <NoMatch t={vm.t} />
          )
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <TrendingUp size={14} color={colors.primary} strokeWidth={2} />
                <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceFaint }}>{vm.t.topMovers}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 3, padding: 3, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
                <ToggleButton active={vm.searchView === 'list'} onPress={() => vm.setSearchView('list')}>
                  <List size={14} color={vm.searchView === 'list' ? colors.primary : colors.onSurfaceFaint} strokeWidth={2.2} />
                </ToggleButton>
                <ToggleButton active={vm.searchView === 'map'} onPress={() => vm.setSearchView('map')}>
                  <GridGlyph size={14} color={vm.searchView === 'map' ? colors.primary : colors.onSurfaceFaint} />
                </ToggleButton>
              </View>
            </View>

            {vm.searchView === 'list' ? (
              <View>
                {vm.topMovers.map((row) => (
                  <SearchRow
                    key={row.id}
                    item={row}
                    locale={vm.locale}
                    added={vm.isWatched(row.id)}
                    onOpen={() => router.push({ pathname: '/detail', params: { id: row.id } })}
                    onPeek={() => vm.openPeek(row.id)}
                    onToggle={() => vm.toggleWatch(row.id)}
                    t={vm.t}
                  />
                ))}
              </View>
            ) : (
              <Heatmap
                tiles={vm.heatTiles}
                containerWidth={width - 44}
                onOpen={(id) => router.push({ pathname: '/detail', params: { id } })}
              />
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function SearchField({ value, onChange, t }: { value: string; onChange: (v: string) => void; t: Strings }) {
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

function ToggleButton({ active, onPress, children }: { active: boolean; onPress: () => void; children: ReactNode }) {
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
function GridGlyph({ size = 14, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={3} width={8.5} height={8.5} rx={1.5} fill={color} />
      <Rect x={12.5} y={3} width={8.5} height={8.5} rx={1.5} fill={color} />
      <Rect x={3} y={12.5} width={8.5} height={8.5} rx={1.5} fill={color} />
      <Rect x={12.5} y={12.5} width={8.5} height={8.5} rx={1.5} fill={color} />
    </Svg>
  );
}

function SearchRow({
  item,
  locale,
  added,
  onOpen,
  onPeek,
  onToggle,
  t,
}: {
  item: DecoratedInstrument;
  locale: string;
  added: boolean;
  onOpen: () => void;
  onPeek: () => void;
  onToggle: () => void;
  t: Strings;
}) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onOpen}
      scaleAmount={0.015}
      style={{ paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}
    >
      <AssetRow
        item={item}
        locale={locale}
        showSparkline={false}
        onAvatarPress={onPeek}
        priceSize={14}
        chgSize={11.5}
        flashPrice={false}
        priceMarginRight={4}
        trailing={<AddButton added={added} onPress={onToggle} t={t} />}
      />
    </PressableScale>
  );
}

function AddButton({ added, onPress, t }: { added: boolean; onPress: () => void; t: Strings }) {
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

function NoMatch({ t }: { t: Strings }) {
  const colors = useThemeColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20, gap: 12 }}>
      <SearchIcon size={42} color={colors.onSurfaceFaint} strokeWidth={1.4} />
      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 16, color: colors.onSurface }}>{t.noMatchT}</Text>
      <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 13.5, color: colors.onSurfaceMuted, textAlign: 'center' }}>
        {t.noMatchS}
      </Text>
    </View>
  );
}
