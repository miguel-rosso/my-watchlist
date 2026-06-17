import { useRouter } from 'expo-router';
import { Check, ChevronLeft, ChevronRight, Moon, Star, Sun } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { InteractionManager, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';

import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { ProfileAvatar } from '@/components/data-display/profile-avatar';
import { PressableScale } from '@/components/ui/pressable-scale';
import type { Lang } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { useProfileViewModel } from '@/viewmodels/use-profile-view-model';

const NAME = 'Alex Morgan';
const EMAIL = 'alex@mywatchlist.app';

export function ProfileView() {
  const vm = useProfileViewModel();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: colors.divider }}>
        <PressableScale
          onPress={() => router.back()}
          style={{ width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
        >
          <ChevronLeft size={20} color={colors.onSurface} strokeWidth={2} />
        </PressableScale>
        <Text style={{ fontFamily: fonts.grotesk.semibold, fontSize: 14, color: colors.onSurfaceMuted }}>{vm.t.profile}</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: insets.bottom + 30 }}>
        {/* Identity */}
        <View style={{ alignItems: 'center', marginTop: 26 }}>
          <ProfileAvatar size={84} elevated />
          <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 20, color: colors.onSurface, marginTop: 14 }}>{NAME}</Text>
          <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 13.5, color: colors.onSurfaceMuted, marginTop: 3 }}>{EMAIL}</Text>
          <View
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 11, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: colors.primaryContainer }}
          >
            <Star size={12} color={colors.primary} fill={colors.primary} strokeWidth={1.5} />
            <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11.5, color: colors.primary }}>{vm.t.member}</Text>
          </View>
        </View>

        {/* Language */}
        <SectionLabel text={vm.t.language} />
        <View style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
          <LanguageRow lang="en" active={vm.lang === 'en'} name={vm.t.langEnName} sub={vm.t.langEnSub} onPress={() => vm.setLang('en')} divider />
          <LanguageRow lang="es" active={vm.lang === 'es'} name={vm.t.langEsName} sub={vm.t.langEsSub} onPress={() => vm.setLang('es')} />
        </View>

        {/* Preferences */}
        <SectionLabel text={vm.t.preferences} top={24} />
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

        {/* Sign out — asks for confirmation before ending the session. */}
        <PressableScale
          onPress={vm.askSignOut}
          accessibilityRole="button"
          accessibilityLabel={vm.t.signOut}
          style={{ alignItems: 'center', justifyContent: 'center', height: 50, borderRadius: 14, borderWidth: 1, borderColor: colors.border, marginTop: 22 }}
        >
          <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 15, color: colors.error }}>{vm.t.signOut}</Text>
        </PressableScale>
      </ScrollView>

      <ConfirmDialog
        visible={vm.confirmingSignOut}
        title={vm.t.signOutTitle}
        message={vm.t.signOutMsg}
        confirmLabel={vm.t.signOut}
        cancelLabel={vm.t.cancel}
        destructive
        onCancel={vm.dismissSignOut}
        onConfirm={() => {
          // Order matters on Android. Leave the Profile screen FIRST (a normal pop back
          // to the tabs root — the very transition the back chevron uses), and only THEN,
          // once the pop has settled, sign out so the LoginView overlay mounts over the
          // tabs root (the same state as a cold app launch). Showing that overlay BEFORE
          // popping a pushed screen is what crashes Android: react-native-screens recycles
          // the popped screen's native views while the overlay sibling is mounted
          // ("child already has a parent"). Both sub-steps here are independently known-good.
          // The dialog unmounts with the popped screen, so no explicit dismiss is needed.
          router.back();
          InteractionManager.runAfterInteractions(() => vm.signOut());
        }}
      />
    </View>
  );
}

function SectionLabel({ text, top = 28 }: { text: string; top?: number }) {
  const colors = useThemeColors();
  return (
    <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11, letterSpacing: 0.66, color: colors.onSurfaceFaint, marginTop: top, marginBottom: 10 }}>{text}</Text>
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

// Rounded flag chip with the prototype's soft drop shadow (outer carries the shadow,
// inner clips the SVG to the 4px radius).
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
