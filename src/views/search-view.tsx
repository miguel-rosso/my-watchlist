import { useRouter } from 'expo-router';
import { List, TrendingUp } from 'lucide-react-native';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Heatmap } from '@/components/data-display/heatmap';
import { Segmented } from '@/components/ui/segmented';
import { layout, fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { useSearchViewModel } from '@/viewmodels/use-search-view-model';

import { NoMatch } from './search/no-match';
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
              <SearchResultsList
                rows={vm.results}
                locale={vm.locale}
                isWatched={vm.isWatched}
                onOpen={(id) => router.push({ pathname: '/detail', params: { id } })}
                onPeek={vm.openPeek}
                onToggle={vm.toggleWatch}
                t={vm.t}
              />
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
