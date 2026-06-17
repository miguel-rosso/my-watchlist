import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Centralized haptics: the single place where we decide "how it feels" for each
// intent and its platform split. On Android `impactAsync` uses the heavy vibration
// motor (feels strong), so we prefer the fine-grained effects of
// `performAndroidHapticsAsync`.

const isAndroid = Platform.OS === 'android';

// Action tap: pressing a button that runs something. The app's base feel.
export function softHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  }
}

// Selection / fine tick: toggles, unchecking, removing an item.
// Segment_Frequent_Tick is meant for sliders/pickers.
export function selectHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Frequent_Tick);
  } else {
    Haptics.selectionAsync();
  }
}

// Value scrubbing: repeated +/- on a stepper. It's a micro-interaction that
// repeats fast, so we want the FAINTEST tick possible. On Android
// Text_Handle_Move (cursor-drag feedback) is usually subtler than
// Segment_Frequent_Tick; on iOS selectionAsync is already very light.
export function stepHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Text_Handle_Move);
  } else {
    Haptics.selectionAsync();
  }
}

// Something completed (a flow or a long task). Native Success pattern on both
// platforms: it's the "achievement" feedback and should be noticed as such.
export function successHaptic() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

// Intentional warning for a destructive action. A single firm hit (a safety
// signal), not iOS's Warning notification pattern, which does a double
// "bump bump" that's annoying when the dialog appears.
export function warnHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject);
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }
}
