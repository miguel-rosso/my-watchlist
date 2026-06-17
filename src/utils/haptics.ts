import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Centralized haptics: one place deciding "how it feels" per intent and its platform split. On
// Android `impactAsync` drives the heavy vibration motor (strong), so we prefer the fine-grained
// effects of `performAndroidHapticsAsync`.

const isAndroid = Platform.OS === 'android';

// Action tap: pressing a button that runs something. The app's base feel.
export function softHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  }
}

// Selection / fine tick: toggles, unchecking, removing an item. Segment_Frequent_Tick suits sliders/pickers.
export function selectHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Frequent_Tick);
  } else {
    Haptics.selectionAsync();
  }
}

// Value scrubbing: fast-repeating +/- on a stepper, so we want the FAINTEST tick. On Android
// Text_Handle_Move (cursor-drag) is subtler than Segment_Frequent_Tick; on iOS selectionAsync is light.
export function stepHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Text_Handle_Move);
  } else {
    Haptics.selectionAsync();
  }
}

// Something completed (a flow or long task). Native Success pattern on both platforms — the
// "achievement" feedback, meant to be noticed.
export function successHaptic() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

// Warning for a destructive action. A single firm hit (safety signal), not iOS's Warning pattern —
// its double "bump bump" is annoying when the dialog appears.
export function warnHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject);
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }
}
