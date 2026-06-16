import { useLang } from '@/state/hooks/use-settings';
import { localeFor, T, type Lang, type Strings } from './strings';

/**
 * Bridges i18n to state. Returns the active dictionary, lang, and the Intl locale
 * (for price/date formatters). Re-renders only when the language changes.
 */
export function useStrings(): { t: Strings; lang: Lang; locale: string } {
  const lang = useLang();
  return { t: T[lang], lang, locale: localeFor(lang) };
}
