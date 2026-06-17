import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useStore } from '@/state/store';
import { useLoginViewModel } from '@/viewmodels/use-login-view-model';

// Layer: ViewModel. We test the biometric button logic (the 3 branches) and the
// label that adapts to the hardware. `expo-local-authentication` is a native module:
// it's mocked (Jest has no fingerprint/face reader). The store actions (login /
// showToast) are mocked in their hook to isolate the VM from its effects.
const mockLogin = jest.fn();
const mockShowToast = jest.fn();
const mockHasHardware = jest.fn();
const mockIsEnrolled = jest.fn();
const mockAuthenticate = jest.fn();
const mockSupportedTypes = jest.fn();

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: () => mockHasHardware(),
  isEnrolledAsync: () => mockIsEnrolled(),
  authenticateAsync: (opts: unknown) => mockAuthenticate(opts),
  supportedAuthenticationTypesAsync: () => mockSupportedTypes(),
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
}));
jest.mock('@/state/hooks/use-session', () => ({ useSessionActions: () => ({ login: mockLogin }) }));
jest.mock('@/state/hooks/use-ui', () => ({ useUiActions: () => ({ showToast: mockShowToast }) }));

describe('useLoginViewModel — Face ID', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useStore.setState({ settings: { theme: 'dark', lang: 'en' } });
    mockHasHardware.mockResolvedValue(true);
    mockIsEnrolled.mockResolvedValue(true);
    mockAuthenticate.mockResolvedValue({ success: true });
    mockSupportedTypes.mockResolvedValue([2]); // FACIAL_RECOGNITION
  });

  it('labels the button as Face ID when the hardware supports facial recognition', async () => {
    mockSupportedTypes.mockResolvedValue([2]);
    const { result } = renderHook(() => useLoginViewModel());
    await waitFor(() => expect(result.current.bioLabel).toBe('Use Face ID'));
    expect(result.current.bioKind).toBe('face');
  });

  it('labels as Touch ID on iOS when only fingerprint is available', async () => {
    mockSupportedTypes.mockResolvedValue([1]); // FINGERPRINT
    const { result } = renderHook(() => useLoginViewModel());
    await waitFor(() => expect(result.current.bioLabel).toBe('Use Touch ID'));
    expect(result.current.bioKind).toBe('fingerprint');
  });

  it('no biometrics enrolled: shows toast and does NOT enter', async () => {
    mockIsEnrolled.mockResolvedValue(false);
    const { result } = renderHook(() => useLoginViewModel());
    await act(async () => {
      await result.current.faceId();
    });
    expect(mockShowToast).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'faceid', titleKey: 'biometricsUnavailable' }),
    );
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('biometrics OK: launches the prompt with PIN fallback and enters the app', async () => {
    mockAuthenticate.mockResolvedValue({ success: true });
    const { result } = renderHook(() => useLoginViewModel());
    await act(async () => {
      await result.current.faceId();
    });
    expect(mockAuthenticate).toHaveBeenCalledWith(expect.objectContaining({ disableDeviceFallback: false }));
    expect(mockLogin).toHaveBeenCalledTimes(1);
    expect(mockShowToast).not.toHaveBeenCalled();
  });

  it('biometrics cancelled/failed: neither enters nor warns', async () => {
    mockAuthenticate.mockResolvedValue({ success: false, error: 'user_cancel' });
    const { result } = renderHook(() => useLoginViewModel());
    await act(async () => {
      await result.current.faceId();
    });
    expect(mockLogin).not.toHaveBeenCalled();
    expect(mockShowToast).not.toHaveBeenCalled();
  });
});
