import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'MyWatchlist',
  slug: 'mywatchlist',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'mywatchlist',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.miguelrosso.mywatchlist',
    appleTeamId: '8DVX286G88',
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#06070a',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    package: 'com.miguelrosso.mywatchlist',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        // Transparent image → the native splash shows ONLY the background color. SplashView's first
        // frame is also just the background (mark/wordmark start at opacity 0), so the OS splash
        // hands off seamlessly and the animated diamond owns the entrance (spin-in, no jump).
        // Background colors mirror --color-background (light/dark).
        image: './assets/images/splash-blank.png',
        resizeMode: 'contain',
        backgroundColor: '#eef1f4',
        dark: { backgroundColor: '#06070a' },
      },
    ],
    [
      'expo-local-authentication',
      { faceIDPermission: 'Allow MyWatchlist to use Face ID to sign you in.' },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    router: {},
    eas: { projectId: 'a4e3b305-f756-46fe-a723-65d4ee96cd08' },
    // Read at runtime by resolveMarketApi(). EXPO_PUBLIC_* is inlined into the JS bundle at build time.
    coingeckoApiKey: process.env.EXPO_PUBLIC_COINGECKO_API_KEY,
  },
};

export default config;
