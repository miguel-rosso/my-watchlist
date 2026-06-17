import { useState } from 'react';
import { InteractionManager } from 'react-native';

import { useStrings } from '@/i18n/use-strings';
import { useSessionActions } from '@/state/hooks/use-session';
import { useSettingsActions, useTheme } from '@/state/hooks/use-settings';

// Profile ViewModel: language + theme + sign out (with confirmation). The confirmation flag lives here (not in the
// view) to keep the view purely presentational.
export function useProfileViewModel() {
  const { t, lang } = useStrings();
  const theme = useTheme();
  const { setLang, toggleTheme } = useSettingsActions();
  const { signOut } = useSessionActions();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  const askSignOut = () => setConfirmingSignOut(true);
  const dismissSignOut = () => setConfirmingSignOut(false);

  // Order matters on Android: pop Profile FIRST via onLeave (the back-chevron transition), then sign out once
  // settled so LoginView mounts over the tabs root (as on cold launch). Showing the overlay BEFORE popping crashes
  // Android — react-native-screens recycles the popped screen's native views while the overlay sibling is mounted.
  const confirmSignOut = (onLeave: () => void) => {
    onLeave();
    InteractionManager.runAfterInteractions(() => signOut());
  };

  return { t, lang, theme, setLang, toggleTheme, signOut, confirmSignOut, confirmingSignOut, askSignOut, dismissSignOut };
}
