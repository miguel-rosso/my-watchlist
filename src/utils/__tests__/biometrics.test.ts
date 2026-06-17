import { resolveBiometric } from '@/utils/biometrics';

// Layer: pure util. Decides which biometric the button shows based on what the OS prompt
// will ACTUALLY use (not what the hardware supports). Key case: Android with finger + face
// → must say "fingerprint", because BiometricPrompt uses fingerprint (face unlock is not
// exposed to apps on almost any Android).
describe('resolveBiometric', () => {
  it('Android with fingerprint and face: uses fingerprint (what the prompt really does)', () => {
    expect(resolveBiometric({ hasFace: true, hasFinger: true }, 'android')).toEqual({
      kind: 'fingerprint',
      labelKey: 'fingerprint',
    });
  });

  it('Android fingerprint only: fingerprint', () => {
    expect(resolveBiometric({ hasFace: false, hasFinger: true }, 'android')).toEqual({
      kind: 'fingerprint',
      labelKey: 'fingerprint',
    });
  });

  it('Android face only: face unlock', () => {
    expect(resolveBiometric({ hasFace: true, hasFinger: false }, 'android')).toEqual({
      kind: 'face',
      labelKey: 'faceUnlock',
    });
  });

  it('iOS with face: Face ID', () => {
    expect(resolveBiometric({ hasFace: true, hasFinger: false }, 'ios')).toEqual({
      kind: 'face',
      labelKey: 'faceId',
    });
  });

  it('iOS fingerprint only: Touch ID', () => {
    expect(resolveBiometric({ hasFace: false, hasFinger: true }, 'ios')).toEqual({
      kind: 'fingerprint',
      labelKey: 'touchId',
    });
  });

  it('no biometrics: falls back to face (copy is irrelevant, the toast blocks it)', () => {
    expect(resolveBiometric({ hasFace: false, hasFinger: false }, 'ios')).toEqual({
      kind: 'face',
      labelKey: 'faceId',
    });
    expect(resolveBiometric({ hasFace: false, hasFinger: false }, 'android')).toEqual({
      kind: 'face',
      labelKey: 'faceUnlock',
    });
  });
});
