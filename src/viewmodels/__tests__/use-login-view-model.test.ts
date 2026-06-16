import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useStore } from '@/state/store';
import { useLoginViewModel } from '@/viewmodels/use-login-view-model';

// Capa: ViewModel. Probamos la lógica del botón biométrico (las 3 ramas) y la
// etiqueta que se adapta al hardware. `expo-local-authentication` es un módulo
// nativo: se mockea (en Jest no hay lector de huella/cara). Las acciones del store
// (login / showToast) se mockean en su hook para aislar el VM de sus efectos.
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

  it('etiqueta el botón como Face ID cuando el hardware soporta reconocimiento facial', async () => {
    mockSupportedTypes.mockResolvedValue([2]);
    const { result } = renderHook(() => useLoginViewModel());
    await waitFor(() => expect(result.current.bioLabel).toBe('Use Face ID'));
    expect(result.current.bioKind).toBe('face');
  });

  it('etiqueta como Touch ID en iOS cuando solo hay huella', async () => {
    mockSupportedTypes.mockResolvedValue([1]); // FINGERPRINT
    const { result } = renderHook(() => useLoginViewModel());
    await waitFor(() => expect(result.current.bioLabel).toBe('Use Touch ID'));
    expect(result.current.bioKind).toBe('fingerprint');
  });

  it('sin biometría enrollada: muestra toast y NO entra', async () => {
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

  it('biometría OK: lanza el prompt con fallback a PIN y entra a la app', async () => {
    mockAuthenticate.mockResolvedValue({ success: true });
    const { result } = renderHook(() => useLoginViewModel());
    await act(async () => {
      await result.current.faceId();
    });
    expect(mockAuthenticate).toHaveBeenCalledWith(expect.objectContaining({ disableDeviceFallback: false }));
    expect(mockLogin).toHaveBeenCalledTimes(1);
    expect(mockShowToast).not.toHaveBeenCalled();
  });

  it('biometría cancelada/fallida: no entra ni avisa', async () => {
    mockAuthenticate.mockResolvedValue({ success: false, error: 'user_cancel' });
    const { result } = renderHook(() => useLoginViewModel());
    await act(async () => {
      await result.current.faceId();
    });
    expect(mockLogin).not.toHaveBeenCalled();
    expect(mockShowToast).not.toHaveBeenCalled();
  });
});
