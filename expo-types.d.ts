// Gemelo VERSIONADO de `expo-env.d.ts` (que Expo genera y mantiene en .gitignore).
// Como `expo-env.d.ts` no llega a CI, sin esto `tsc` no carga `expo/types` y falla al
// resolver la declaración de `*.css` (p. ej. `import '@root/global.css'` en
// app/_layout.tsx → error TS2882). Esta referencia carga los mismos tipos de Expo
// (css, react-native-web, metro) de forma determinista, en local y en CI.
/// <reference types="expo/types" />
