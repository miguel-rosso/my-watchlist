// Config de Jest para Expo. Archivo aparte (como metro.config.js / eslint.config.js).
/** @type {import('jest').Config} */
module.exports = {
  // Preset oficial de Expo: transforma módulos Expo/RN y mockea lo nativo.
  preset: 'jest-expo',

  // Resolver de react-native-worklets: filtra las extensiones `.native` para que
  // Reanimated 4 (que depende de worklets) resuelva su build correcto en Jest.
  resolver: '<rootDir>/node_modules/react-native-worklets/jest/resolver.js',

  // Mocks globales (Reanimated, AsyncStorage). Corre tras montar el entorno.
  setupFilesAfterEnv: ['<rootDir>/jest-setup.ts'],

  // Jest NO lee `paths` de tsconfig.json: hay que replicar los alias aquí.
  // Las entradas más específicas van primero (gana la primera coincidencia).
  moduleNameMapper: {
    '^@/app/(.*)$': '<rootDir>/app/$1',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@root/(.*)$': '<rootDir>/$1',
  },

  // El `transformIgnorePatterns` REEMPLAZA al del preset (no se mergea), así que
  // copiamos su lista y añadimos `uniwind` (es ESM `type: module` y debe
  // transformarse para que futuros tests de Views que usen useThemeColors corran).
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|uniwind))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],

  // Cobertura: reporta sobre el código de src/, excluyendo los propios tests
  // y cualquier helper/fixture dentro de carpetas __tests__.
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/__tests__/**',
    '!src/**/*.d.ts',
  ],
};
