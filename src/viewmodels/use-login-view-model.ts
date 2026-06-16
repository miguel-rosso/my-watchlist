import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { useStrings } from '@/i18n/use-strings';
import { useSessionActions } from '@/state/hooks/use-session';
import { useUiActions } from '@/state/hooks/use-ui';
import { resolveBiometric } from '@/utils/biometrics';

// Login logic: any credentials work; "Sign in" fakes an 850ms auth with a spinner,
// then flips the session to the app shell. The biometric button runs the REAL OS
// prompt (expo-local-authentication): Face ID / Touch ID / fingerprint, with the
// device passcode offered as the in-prompt fallback. No biometrics enrolled → toast.
export function useLoginViewModel() {
  const { login } = useSessionActions();
  const { showToast } = useUiActions();
  const { t } = useStrings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authing, setAuthing] = useState(false);
  const [bioTypes, setBioTypes] = useState<LocalAuthentication.AuthenticationType[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Detect the device's biometric hardware once, to label the button accordingly.
  useEffect(() => {
    let alive = true;
    LocalAuthentication.supportedAuthenticationTypesAsync().then((types) => {
      if (alive) setBioTypes(types);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Label the button by what the OS prompt will ACTUALLY use (see resolveBiometric): on
  // Android fingerprint wins over the hardware-reported face (face unlock isn't usable by
  // third-party apps); iOS exposes a single biometric so its report is taken as-is.
  const hasFace = bioTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
  const hasFinger = bioTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
  const { kind: bioKind, labelKey } = resolveBiometric({ hasFace, hasFinger }, Platform.OS === 'ios' ? 'ios' : 'android');
  const bioLabel = t[labelKey];

  const submit = () => {
    if (authing) return;
    setAuthing(true);
    timer.current = setTimeout(() => {
      setAuthing(false);
      login();
    }, 850);
  };

  // Real biometric unlock. hasHardware + isEnrolled gate the prompt; if nothing is
  // enrolled we surface a toast (per spec). disableDeviceFallback:false keeps the OS
  // passcode option inside the native sheet. Cancel/fail → no-op, the user retries.
  const faceId = async () => {
    const enrolled =
      (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
    if (!enrolled) {
      showToast({ kind: 'faceid', titleKey: 'biometricsUnavailable', sub: t.biometricsUnavailableSub });
      return;
    }
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: t.faceIdPrompt,
      disableDeviceFallback: false,
    });
    if (res.success) login();
  };

  return { t, email, setEmail, password, setPassword, authing, submit, faceId, bioLabel, bioKind };
}
