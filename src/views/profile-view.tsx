import { useRouter } from 'expo-router';
import { Check, ChevronLeft, ChevronRight, LogOut, Moon, Sun } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';

import { ProfileAvatar } from '@/components/profile-avatar';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Lang } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { useProfileViewModel } from '@/viewmodels/use-profile-view-model';

const NAME = 'Alex Morgan';
const EMAIL = 'alex.morgan@mywatchlist.app';

export function ProfileView() {
  const vm = useProfileViewModel();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 }}>
        <PressableScale onPress={() => router.back()} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
          <ChevronLeft size={24} color={colors.onSurface} strokeWidth={2} />
        </PressableScale>
        <Text style={{ flex: 1, textAlign: 'center', fontFamily: fonts.grotesk.bold, fontSize: 16, color: colors.onSurface }}>{vm.t.profile}</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: insets.bottom + 30 }}>
        {/* Identity */}
        <View style={{ alignItems: 'center', marginTop: 14, gap: 12 }}>
          <ProfileAvatar size={84} />
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 22, color: colors.onSurface }}>{NAME}</Text>
            <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 13.5, color: colors.onSurfaceFaint }}>{EMAIL}</Text>
          </View>
          <View style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 9, backgroundColor: colors.primaryContainer }}>
            <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11.5, letterSpacing: 0.4, color: colors.primary }}>{vm.t.member}</Text>
          </View>
        </View>

        {/* Language */}
        <SectionLabel text={vm.t.language} />
        <View style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
          <LanguageRow lang="en" active={vm.lang === 'en'} name={vm.t.langEnName} sub={vm.t.langEnSub} onPress={() => vm.setLang('en')} divider />
          <LanguageRow lang="es" active={vm.lang === 'es'} name={vm.t.langEsName} sub={vm.t.langEsSub} onPress={() => vm.setLang('es')} />
        </View>

        {/* Preferences */}
        <SectionLabel text={vm.t.preferences} />
        <PressableScale
          onPress={vm.toggleTheme}
          scaleAmount={0.005}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}
        >
          <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainer }}>
            {vm.theme === 'dark' ? (
              <Moon size={17} color={colors.primary} strokeWidth={1.7} />
            ) : (
              <Sun size={17} color={colors.primary} strokeWidth={1.7} />
            )}
          </View>
          <Text style={{ flex: 1, fontFamily: fonts.manrope.semibold, fontSize: 15, color: colors.onSurface }}>{vm.t.appearance}</Text>
          <ChevronRight size={18} color={colors.onSurfaceFaint} strokeWidth={2} />
        </PressableScale>

        {/* Sign out */}
        <PressableScale
          onPress={() => {
            vm.signOut();
            router.back();
          }}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.error, marginTop: 28 }}
        >
          <LogOut size={18} color={colors.error} strokeWidth={1.8} />
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 15, color: colors.error }}>{vm.t.signOut}</Text>
        </PressableScale>
      </ScrollView>
    </View>
  );
}

function SectionLabel({ text }: { text: string }) {
  const colors = useThemeColors();
  return (
    <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 12, letterSpacing: 0.72, color: colors.onSurfaceMuted, marginTop: 28, marginBottom: 10 }}>{text}</Text>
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

function FlagUS() {
  return (
    <View style={{ width: 34, height: 23, borderRadius: 4, overflow: 'hidden' }}>
      <Svg width={34} height={23} viewBox="0 0 30 20">
        <Rect width={30} height={20} fill="#ffffff" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <Rect key={i} y={i * 3.08} width={30} height={1.54} fill="#b22234" />
        ))}
        <Rect width={12.5} height={10.77} fill="#3c3b6e" />
      </Svg>
    </View>
  );
}

function FlagES() {
  return (
    <View style={{ width: 34, height: 23, borderRadius: 4, overflow: 'hidden' }}>
      <Svg width={34} height={23} viewBox="0 0 30 20">
        <Rect width={30} height={20} fill="#c60b1e" />
        <Rect y={5} width={30} height={10} fill="#ffc400" />
      </Svg>
    </View>
  );
}
