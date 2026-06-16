import { useState } from 'react';

import { useStrings } from '@/i18n/use-strings';
import { useSessionActions } from '@/state/hooks/use-session';
import { useSettingsActions, useTheme } from '@/state/hooks/use-settings';

// ViewModel de perfil: idioma + tema + cerrar sesión (con confirmación). El flag de
// confirmación vive aquí (no en la vista) para que la vista quede sólo de presentación.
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
