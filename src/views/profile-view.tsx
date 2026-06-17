import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, Moon, Star, Sun } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { ProfileAvatar } from '@/components/data-display/profile-avatar';
import { PressableScale } from '@/components/ui/pressable-scale';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { useProfileViewModel } from '@/viewmodels/use-profile-view-model';
import { LanguagePicker } from '@/views/profile/language-picker';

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

        <SectionLabel text={vm.t.language} />
        <LanguagePicker
          lang={vm.lang}
          setLang={vm.setLang}
          enName={vm.t.langEnName}
          enSub={vm.t.langEnSub}
          esName={vm.t.langEsName}
          esSub={vm.t.langEsSub}
        />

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
        onConfirm={() => vm.confirmSignOut(() => router.back())}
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
