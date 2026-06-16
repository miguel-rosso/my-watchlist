import { useStrings } from '@/i18n/use-strings';
import { useSessionActions } from '@/state/hooks/use-session';
import { useSettingsActions, useTheme } from '@/state/hooks/use-settings';

// ViewModel de perfil: idioma + tema + cerrar sesión.
export function useProfileViewModel() {
  const { t, lang } = useStrings();
  const theme = useTheme();
  const { setLang, toggleTheme } = useSettingsActions();
  const { signOut } = useSessionActions();
  return { t, lang, theme, setLang, toggleTheme, signOut };
}
