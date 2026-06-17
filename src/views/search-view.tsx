import { useRouter } from 'expo-router';
import { List, TrendingUp } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/data-display/avatar';
import { Heatmap } from '@/components/data-display/heatmap';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { useSearchViewModel } from '@/viewmodels/use-search-view-model';

import { NoMatch } from './search/no-match';
import { AddButton } from './search/add-button';
import { GridGlyph, SearchField, ToggleButton } from './search/search-field';
import { SearchResultsList } from './search/search-results-list';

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
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16 + layout.headerBar, paddingBottom: layout.listBottomPad }}
      >
        <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface }}>{vm.t.search}</Text>

        <SearchField value={vm.query} onChange={vm.setQuery} t={vm.t} />

        <View style={{ marginTop: 13 }}>
          <Segmented
            variant="category"
            options={[
              { key: 'all', label: vm.t.all },
              { key: 'layer1', label: vm.t.catLayer1 },
              { key: 'defi', label: vm.t.catDefi },
              { key: 'stablecoin', label: vm.t.catStablecoin },
              { key: 'meme', label: vm.t.catMeme },
              { key: 'exchange', label: vm.t.catExchange },
            ]}
            value={vm.cat}
            onChange={(k) => vm.setCat(k as typeof vm.cat)}
          />
        </View>

        {vm.isSearching ? (
          vm.searching ? (
            <View style={{ marginTop: 32, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : vm.searchError ? (
            <LoadError message={vm.t.searchErr} retryLabel={vm.t.tryAgain} onRetry={vm.retrySearch} />
          ) : vm.results.length > 0 ? (
            <View style={{ marginTop: 16 }}>
              {vm.results.map((r) => (
                <PressableScale
                  key={r.id}
                  onPress={() => router.push({ pathname: '/detail', params: { id: r.id } })}
                  scaleAmount={0.015}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}
                >
                  <Avatar id={r.id} mono={r.symbol.slice(0, 2).toUpperCase()} logoUrl={r.thumb} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ fontFamily: fonts.manrope.semibold, fontSize: 15, color: colors.onSurface }}>{r.name}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.regular, fontSize: 12, color: colors.onSurfaceFaint, marginTop: 2 }}>{`${r.symbol.toUpperCase()}/USD`}</Text>
                  </View>
                  <AddButton added={vm.isWatched(r.id)} onPress={() => vm.addSearched(r.id)} t={vm.t} />
                </PressableScale>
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

            {vm.browsing && vm.topMovers.length === 0 ? (
              <View style={{ marginTop: 32, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : vm.browseError && vm.topMovers.length === 0 ? (
              <LoadError message={vm.t.errS} retryLabel={vm.t.tryAgain} onRetry={vm.retryBrowse} />
            ) : !vm.browsing && vm.topMovers.length === 0 ? (
              <View style={{ marginTop: 32, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 14, color: colors.onSurfaceFaint }}>{vm.t.noData}</Text>
              </View>
            ) : vm.searchView === 'list' ? (
              <View>
                <SearchResultsList
                  rows={vm.topMovers}
                  locale={vm.locale}
                  isWatched={vm.isWatched}
                  onOpen={(id) => router.push({ pathname: '/detail', params: { id } })}
                  onPeek={vm.openPeek}
                  onToggle={vm.toggleWatch}
                  t={vm.t}
                />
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

// Inline error + retry for the search/browse surfaces (so a failed request isn't shown as "no results").
function LoadError({ message, retryLabel, onRetry }: { message: string; retryLabel: string; onRetry: () => void }) {
  const colors = useThemeColors();
  return (
    <View style={{ marginTop: 32, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 14, color: colors.onSurfaceFaint, textAlign: 'center' }}>{message}</Text>
      <PressableScale
        onPress={onRetry}
        style={{ paddingVertical: 8, paddingHorizontal: 18, borderRadius: 9, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
      >
        <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14, color: colors.primary }}>{retryLabel}</Text>
      </PressableScale>
    </View>
  );
}
