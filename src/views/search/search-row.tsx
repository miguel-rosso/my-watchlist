import { StyleSheet } from 'react-native';

import { AssetRow } from '@/components/data-display/asset-row';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Strings } from '@/i18n/strings';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { useThemeColors } from '@/theme/use-theme-colors';

import { AddButton } from './add-button';

export function SearchRow({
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
