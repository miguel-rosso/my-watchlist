import { useRef, useState } from 'react';

import { useStrings } from '@/i18n/use-strings';
import { useSessionActions } from '@/state/hooks/use-session';

// Login logic: any credentials work; "Sign in" fakes an 850ms auth with a spinner,
// then flips the session to the app shell. Face ID is the instant demo path.
export function useLoginViewModel() {
  const { login } = useSessionActions();
  const { t } = useStrings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authing, setAuthing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const submit = () => {
    if (authing) return;
    setAuthing(true);
    timer.current = setTimeout(() => {
      setAuthing(false);
      login();
    }, 850);
  };

  return { t, email, setEmail, password, setPassword, authing, submit, faceId: login };
}
