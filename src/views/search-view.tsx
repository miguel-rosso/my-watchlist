import { useRouter } from 'expo-router';
import { Check, LayoutGrid, List, Plus, Search as SearchIcon, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssetRow } from '@/components/asset-row';
import { Heatmap } from '@/components/heatmap';
import { Segmented } from '@/components/segmented';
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
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: layout.listBottomPad }}
      >
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface }}>{vm.t.search}</Text>

        <SearchField value={vm.query} onChange={vm.setQuery} t={vm.t} />

        <View style={{ marginTop: 14 }}>
          <Segmented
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
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 8 }}>
              <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceMuted }}>{vm.t.topMovers}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <ToggleIcon active={vm.searchView === 'list'} onPress={() => vm.setSearchView('list')} Icon={List} />
                <ToggleIcon active={vm.searchView === 'map'} onPress={() => vm.setSearchView('map')} Icon={LayoutGrid} />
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
        style={{ flex: 1, fontFamily: fonts.grotesk.regular, fontSize: 15, color: colors.onSurface }}
      />
      {value.length > 0 ? (
        <Pressable onPress={() => onChange('')} hitSlop={8}>
          <X size={18} color={colors.onSurfaceFaint} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

function ToggleIcon({ active, onPress, Icon }: { active: boolean; onPress: () => void; Icon: typeof List }) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      style={{
        width: 34,
        height: 34,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? colors.surfaceContainer : 'transparent',
        borderWidth: 1,
        borderColor: active ? colors.border : 'transparent',
      }}
    >
      <Icon size={17} color={active ? colors.primary : colors.onSurfaceFaint} strokeWidth={1.8} />
    </PressableScale>
  );
}

function SearchRow({
  item,
  locale,
  added,
  onOpen,
  onToggle,
  t,
}: {
  item: DecoratedInstrument;
  locale: string;
  added: boolean;
  onOpen: () => void;
  onToggle: () => void;
  t: Strings;
}) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onOpen}
      scaleAmount={0.015}
      style={{ paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}
    >
      <AssetRow item={item} locale={locale} showSparkline={false} trailing={<AddButton added={added} onPress={onToggle} t={t} />} />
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
            gap: 4,
            paddingVertical: 7,
            paddingHorizontal: 13,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: added ? 'transparent' : colors.primary,
            backgroundColor: added ? colors.primaryContainer : 'transparent',
          },
          anim,
        ]}
      >
        {added ? <Check size={14} color={colors.primary} strokeWidth={2.4} /> : <Plus size={14} color={colors.primary} strokeWidth={2.4} />}
        <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12.5, color: colors.primary }}>{added ? t.added : t.add}</Text>
      </Animated.View>
    </Pressable>
  );
}

function NoMatch({ t }: { t: Strings }) {
  const colors = useThemeColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 60, gap: 8 }}>
      <SearchIcon size={30} color={colors.onSurfaceDim} strokeWidth={1.6} />
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 17, color: colors.onSurface, marginTop: 4 }}>{t.noMatchT}</Text>
      <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 13.5, color: colors.onSurfaceFaint, textAlign: 'center', maxWidth: 260 }}>
        {t.noMatchS}
      </Text>
    </View>
  );
}
