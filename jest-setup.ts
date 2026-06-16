// Setup global de Jest: mocks que deben existir antes de cualquier test.

import { setUpTests } from 'react-native-reanimated';

// Reanimated: implementación JS de las animaciones en el entorno de test (corren
// síncronas, sin UI thread). Requiere el plugin de reanimated en babel (lo aporta
// babel-preset-expo) y el resolver de worklets (en jest.config.js).
setUpTests();

// AsyncStorage: el adaptador de `persist` (src/state/storage.ts) lo usa al hidratar
// el store. Sin este mock, el módulo nativo es null y lanza al crear el store.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
