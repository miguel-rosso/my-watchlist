import '@root/global.css';

import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AlertSheet } from '@/components/alert-sheet';
import { Peek } from '@/components/peek';
import { Toast } from '@/components/toast';
import { useHydrated, useScreen } from '@/state/hooks/use-session';
import { useTheme } from '@/state/hooks/use-settings';
import { useThemeColors } from '@/theme/use-theme-colors';
import { LoginView } from '@/views/login-view';
import { SplashView } from '@/views/splash-view';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Per-weight font files (custom fonts don't cascade fontWeight on Android).
  const [fontsLoaded] = useFonts({
    'Manrope-Regular': require('@/assets/fonts/Manrope-Regular.ttf'),
    'Manrope-Medium': require('@/assets/fonts/Manrope-Medium.ttf'),
    'Manrope-SemiBold': require('@/assets/fonts/Manrope-SemiBold.ttf'),
    'Manrope-Bold': require('@/assets/fonts/Manrope-Bold.ttf'),
    'Manrope-ExtraBold': require('@/assets/fonts/Manrope-ExtraBold.ttf'),
    'SpaceGrotesk-Regular': require('@/assets/fonts/SpaceGrotesk-Regular.ttf'),
    'SpaceGrotesk-Medium': require('@/assets/fonts/SpaceGrotesk-Medium.ttf'),
    'SpaceGrotesk-SemiBold': require('@/assets/fonts/SpaceGrotesk-SemiBold.ttf'),
    'SpaceGrotesk-Bold': require('@/assets/fonts/SpaceGrotesk-Bold.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppShell />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AppShell() {
  const colors = useThemeColors();
  const theme = useTheme();
  const hydrated = useHydrated();
  const screen = useScreen();
  const [splashDone, setSplashDone] = useState(false);

  // Branded splash until both its 2s animation AND store rehydration finish; then the
  // login overlay (until authenticated). Detail/Profile are native pushes; peek, alert
  // sheet and toast are store-driven overlays layered above the navigator.
  const showSplash = !splashDone || !hydrated;
  const showLogin = !showSplash && screen === 'login';

  const navTheme =
    theme === 'dark'
      ? { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.background } }
      : { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.background } };

  return (
    <ThemeProvider value={navTheme}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="detail" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="profile" options={{ animation: 'slide_from_right' }} />
        </Stack>

        <AlertSheet />
        <Peek />

        {showSplash ? (
          <View style={StyleSheet.absoluteFill}>
            <SplashView onDone={() => setSplashDone(true)} />
          </View>
        ) : null}
        {showLogin ? (
          <View style={StyleSheet.absoluteFill}>
            <LoginView />
          </View>
        ) : null}

        {/* Toast is the top-most overlay so it shows above the login/splash overlays too. */}
        <Toast />
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      </View>
    </ThemeProvider>
  );
}
