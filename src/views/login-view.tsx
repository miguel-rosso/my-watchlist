import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/ui/pressable-scale';
import { useLoginViewModel } from '@/viewmodels/use-login-view-model';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

export function LoginView() {
  const { t, email, setEmail, password, setPassword, authing, submit, faceId } = useLoginViewModel();
  const colors = useThemeColors();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={{ flex: 1, justifyContent: 'space-between', paddingHorizontal: 30, paddingVertical: 24 }}>
            {/* Brand */}
            <View style={{ alignItems: 'flex-start', marginTop: 28 }}>
              <View
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 20,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <LinearGradient
                  colors={[colors.surfaceContainer, colors.surface]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                />
                <View
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    borderWidth: 1.5,
                    borderColor: colors.primary,
                    transform: [{ rotate: '45deg' }],
                  }}
                />
              </View>
              <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 28, color: colors.onSurface, marginTop: 22, letterSpacing: -0.4 }}>
                MyWatchlist<Text style={{ color: colors.primary }}>.</Text>
              </Text>
              <Text style={{ fontFamily: fonts.manrope.medium, fontSize: 14.5, color: colors.onSurfaceMuted, marginTop: 8 }}>
                {t.tagline}
              </Text>
            </View>

            {/* Fields */}
            <View style={{ gap: 16 }}>
              <Field label={t.email} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <Field label={t.password} value={password} onChangeText={setPassword} secureTextEntry />
            </View>

            {/* Actions */}
            <View style={{ gap: 12 }}>
              <PressableScale onPress={submit} disabled={authing} style={{ borderRadius: 14, overflow: 'hidden' }}>
                <LinearGradient
                  colors={[colors.goldLight, colors.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: 14 }}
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
                  height: 52,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 15, color: colors.onSurfaceMuted }}>{t.faceId}</Text>
              </PressableScale>

              <Text style={{ fontFamily: fonts.manrope.regular, fontSize: 12.5, color: colors.onSurfaceFaint, textAlign: 'center', marginTop: 4 }}>
                {t.demo}
              </Text>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

// Labelled input with a gold focus border + glow ring (the prototype's :focus state).
function Field({
  label,
  ...input
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  const colors = useThemeColors();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontFamily: fonts.manrope.bold, fontSize: 11, letterSpacing: 0.77, color: colors.onSurfaceMuted }}>{label}</Text>
      <View
        style={{
          height: 54,
          borderRadius: 14,
          backgroundColor: colors.surface,
          borderWidth: focused ? 1.5 : 1,
          borderColor: focused ? colors.primary : colors.border,
          paddingHorizontal: 16,
          justifyContent: 'center',
          ...(focused
            ? Platform.select({
                ios: { shadowColor: colors.primary, shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
                android: {},
              })
            : null),
        }}
      >
        <TextInput
          {...input}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={colors.onSurfaceDim}
          style={{ fontFamily: fonts.grotesk.regular, fontSize: 16, color: colors.onSurface }}
        />
      </View>
    </View>
  );
}
