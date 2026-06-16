import { resolveBiometric } from '@/utils/biometrics';

// Capa: util pura. Decide qué biometría mostrará el botón según lo que el prompt del
// SO REALMENTE usará (no según lo que el hardware soporta). El caso clave: Android con
// huella + face → debe decir "huella", porque BiometricPrompt usa huella (el face
// unlock no se expone a apps en casi ningún Android).
describe('resolveBiometric', () => {
  it('Android con huella y face: usa huella (lo que el prompt hará de verdad)', () => {
    expect(resolveBiometric({ hasFace: true, hasFinger: true }, 'android')).toEqual({
      kind: 'fingerprint',
      labelKey: 'fingerprint',
    });
  });

  it('Android solo huella: huella', () => {
    expect(resolveBiometric({ hasFace: false, hasFinger: true }, 'android')).toEqual({
      kind: 'fingerprint',
      labelKey: 'fingerprint',
    });
  });

  it('Android solo face: face unlock', () => {
    expect(resolveBiometric({ hasFace: true, hasFinger: false }, 'android')).toEqual({
      kind: 'face',
      labelKey: 'faceUnlock',
    });
  });

  it('iOS con face: Face ID', () => {
    expect(resolveBiometric({ hasFace: true, hasFinger: false }, 'ios')).toEqual({
      kind: 'face',
      labelKey: 'faceId',
    });
  });

  it('iOS solo huella: Touch ID', () => {
    expect(resolveBiometric({ hasFace: false, hasFinger: true }, 'ios')).toEqual({
      kind: 'fingerprint',
      labelKey: 'touchId',
    });
  });

  it('sin biometría: cae a face (el copy es irrelevante, lo bloquea el toast)', () => {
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
