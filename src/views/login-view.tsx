import { LinearGradient } from 'expo-linear-gradient';
import { Fingerprint, ScanFace } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/ui/pressable-scale';
import { BRAND_GOLD, BRAND_MARK_GRADIENT } from '@/theme/brand';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { useLoginViewModel } from '@/viewmodels/use-login-view-model';

export function LoginView() {
  const { t, email, setEmail, password, setPassword, authing, submit, faceId, bioLabel, bioKind } = useLoginViewModel();
  const colors = useThemeColors();
  const BioIcon = bioKind === 'fingerprint' ? Fingerprint : ScanFace;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        {/* behavior must be set on BOTH platforms. Under Android edge-to-edge (default since Expo SDK 54),
            windowSoftInputMode="adjustResize" no longer resizes the window, so KeyboardAvoidingView has to do the
            avoidance itself off the keyboard events — with behavior=undefined it did nothing and the keyboard
            overlapped the inputs. 'padding' shrinks the content region above the keyboard; the ScrollView scrolls. */}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {/* ScrollView (not a rigid flex View): keeps the space-between spread when there's room, but lets the
              content scroll once the keyboard shrinks the area below the content's natural height — otherwise the
              lower inputs/buttons overflow under the keyboard with no way to reach them. */}
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', paddingTop: 30, paddingHorizontal: 30, paddingBottom: 36 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={{ height: 8 }} />

            {/* Brand */}
            <View style={{ alignItems: 'center' }}>
              <LogoMark />
              <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 28, color: colors.onSurface, letterSpacing: -0.42, marginTop: 18, textAlign: 'center' }}>
                MyWatchlist<Text style={{ color: colors.primary }}>.</Text>
              </Text>
              <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 14, color: colors.onSurfaceMuted, marginTop: 8, textAlign: 'center' }}>
                {t.tagline}
              </Text>
            </View>

            {/* Form */}
            <View>
              <Field label={t.email} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder={t.emailPh} />
              <View style={{ marginTop: 14 }}>
                <Field label={t.password} value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
              </View>

              <PressableScale
                onPress={submit}
                disabled={authing}
                style={{
                  marginTop: 22,
                  borderRadius: 14,
                  ...Platform.select({
                    ios: { shadowColor: colors.primary, shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
                    android: { elevation: 6 },
                  }),
                }}
              >
                {/* gold gradient is vertical (180deg #e0c285 -> gold) */}
                <LinearGradient
                  colors={[colors.goldLight, colors.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={{ height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}
                >
                  {authing ? (
                    <ActivityIndicator color={colors.onPrimary} />
                  ) : (
                    <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 16, color: colors.onPrimary }}>{t.signIn}</Text>
                  )}
                </LinearGradient>
              </PressableScale>

              <PressableScale
                onPress={faceId}
                style={{
                  marginTop: 12,
                  height: 50,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 9,
                }}
              >
                <BioIcon size={19} color={colors.onSurfaceMuted} strokeWidth={1.6} />
                <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 14.5, color: colors.onSurfaceMuted }}>{bioLabel}</Text>
              </PressableScale>
            </View>

            {/* Demo hint */}
            <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 12, color: colors.onSurfaceFaint, textAlign: 'center' }}>{t.demo}</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

// 68px rounded-square brand mark: dark gradient field, gold diamond outline (32) + gradient
// core (13). Outer wrapper carries the drop shadow; inner clips the fill.
function LogoMark() {
  const colors = useThemeColors();
  return (
    <View
      style={{
        borderRadius: 20,
        ...Platform.select({
          ios: { shadowColor: '#000', shadowOpacity: 0.7, shadowRadius: 22, shadowOffset: { width: 0, height: 8 } },
          android: { elevation: 10 },
        }),
      }}
    >
      <View style={{ width: 68, height: 68, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <LinearGradient colors={BRAND_MARK_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 0.34, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* inset top highlight */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.06)' }} />
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 9,
            borderWidth: 1.5,
            borderColor: colors.primary,
            transform: [{ rotate: '45deg' }],
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <LinearGradient colors={[BRAND_GOLD, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 13, height: 13, borderRadius: 4 }} />
        </View>
      </View>
    </View>
  );
}

// Labelled input with a gold focus border + flat 3px primary-container focus ring.
function Field({ label, ...input }: { label: string } & React.ComponentProps<typeof TextInput>) {
  const colors = useThemeColors();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 5 }}>
      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11, letterSpacing: 0.77, color: colors.onSurfaceFaint, paddingLeft: 2 }}>{label}</Text>
      <View style={{ position: 'relative' }}>
        {focused ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: -3, left: -3, right: -3, bottom: -3, borderRadius: 17, backgroundColor: colors.primaryContainer }} />
        ) : null}
        <View
          style={{
            height: 54,
            borderRadius: 14,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: focused ? colors.primary : colors.border,
            paddingHorizontal: 16,
            justifyContent: 'center',
          }}
        >
          <TextInput
            {...input}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholderTextColor={colors.onSurfaceDim}
            style={{ fontFamily: fonts.manrope.regular, fontSize: 16, color: colors.onSurface }}
          />
        </View>
      </View>
    </View>
  );
}
