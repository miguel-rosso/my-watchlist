import type { Strings } from '@/i18n/strings';

export type BioKind = 'face' | 'fingerprint';

// Resolve which biometric the OS prompt will ACTUALLY use, plus its button label/icon.
// `supportedAuthenticationTypesAsync()` reports HARDWARE capabilities, not what the prompt presents:
//   - iOS exposes one biometric per device → trust what's reported.
//   - Android's BiometricPrompt prefers an enrolled fingerprint; face unlock is rarely available to
//     third-party apps, so fingerprint wins when present.
// Falls back to face copy when nothing is detected (unavailable case is gated by a toast elsewhere,
// so the label is cosmetic there).
export function resolveBiometric(
  { hasFace, hasFinger }: { hasFace: boolean; hasFinger: boolean },
  os: 'ios' | 'android',
): { kind: BioKind; labelKey: keyof Strings } {
  const useFingerprint = os === 'ios' ? hasFinger && !hasFace : hasFinger;
  if (useFingerprint) return { kind: 'fingerprint', labelKey: os === 'ios' ? 'touchId' : 'fingerprint' };
  return { kind: 'face', labelKey: os === 'ios' ? 'faceId' : 'faceUnlock' };
}
