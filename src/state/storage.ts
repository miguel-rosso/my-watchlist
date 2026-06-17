import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

// Storage adapter for the `persist` middleware.
// `createJSONStorage` handles JSON serialize/deserialize for us.
// Abstracting it here lets us swap the engine without touching the store.
//
// For very frequent writes, swap to `react-native-mmkv` (~30x faster):
//   import { MMKV } from 'react-native-mmkv';
//   const mmkv = new MMKV();
//   export const persistStorage = createJSONStorage(() => ({
//     getItem: (k) => mmkv.getString(k) ?? null,
//     setItem: (k, v) => mmkv.set(k, v),
//     removeItem: (k) => mmkv.delete(k),
//   }));
export const persistStorage = createJSONStorage(() => AsyncStorage);
