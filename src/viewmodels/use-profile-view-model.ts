import { useState } from 'react';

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

  return { t, lang, theme, setLang, toggleTheme, signOut, confirmingSignOut, askSignOut, dismissSignOut };
}
