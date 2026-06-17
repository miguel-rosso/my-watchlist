import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { PressableScale } from '@/components/ui/pressable-scale';
import type { Lang } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

type LanguagePickerProps = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  enName: string;
  enSub: string;
  esName: string;
  esSub: string;
};

// Language section: the two language rows inside their bordered card.
export function LanguagePicker({ lang, setLang, enName, enSub, esName, esSub }: LanguagePickerProps) {
  const colors = useThemeColors();
  return (
    <View style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <LanguageRow lang="en" active={lang === 'en'} name={enName} sub={enSub} onPress={() => setLang('en')} divider />
      <LanguageRow lang="es" active={lang === 'es'} name={esName} sub={esSub} onPress={() => setLang('es')} />
    </View>
  );
}

function LanguageRow({
  lang,
  active,
  name,
  sub,
  onPress,
  divider,
}: {
  lang: Lang;
  active: boolean;
  name: string;
  sub: string;
  onPress: () => void;
  divider?: boolean;
}) {
  const colors = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      scaleAmount={0.01}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: divider ? 1 : 0, borderBottomColor: colors.divider }}
    >
      {lang === 'en' ? <FlagUS /> : <FlagES />}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 15, color: colors.onSurface }}>{name}</Text>
        <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 12.5, color: colors.onSurfaceFaint }}>{sub}</Text>
      </View>
      {active ? <Check size={21} color={colors.primary} strokeWidth={2.6} /> : null}
    </PressableScale>
  );
}

// Rounded flag chip: outer carries the soft drop shadow, inner clips the SVG to the 4px radius.
function FlagFrame({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        borderRadius: 4,
        ...Platform.select({
          ios: { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 1.5, shadowOffset: { width: 0, height: 1 } },
          android: { elevation: 2 },
        }),
      }}
    >
      <View style={{ width: 34, height: 23, borderRadius: 4, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

function FlagUS() {
  return (
    <FlagFrame>
      <Svg width={34} height={23} viewBox="0 0 30 20">
        <Rect width={30} height={20} fill="#ffffff" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <Rect key={i} y={i * 3.08} width={30} height={1.54} fill="#b22234" />
        ))}
        <Rect width={12.5} height={10.77} fill="#3c3b6e" />
      </Svg>
    </FlagFrame>
  );
}

function FlagES() {
  return (
    <FlagFrame>
      <Svg width={34} height={23} viewBox="0 0 30 20">
        <Rect width={30} height={20} fill="#c60b1e" />
        <Rect y={5} width={30} height={10} fill="#ffc400" />
      </Svg>
    </FlagFrame>
  );
}
