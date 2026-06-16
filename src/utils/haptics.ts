import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Haptics centralizados: único sitio donde se decide "cómo se siente" cada
// intención y su split por plataforma. En Android `impactAsync` usa el motor
// de vibración pesado (se siente fuerte), así que preferimos los efectos finos
// de `performAndroidHapticsAsync`.

const isAndroid = Platform.OS === 'android';

// Tap de acción: pulsar un botón que ejecuta algo. El feel base de la app.
export function softHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm);
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  }
}

// Selección / tick fino: toggles, desmarcar, quitar item.
// Segment_Frequent_Tick está pensado para sliders/pickers.
export function selectHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Frequent_Tick);
  } else {
    Haptics.selectionAsync();
  }
}

// Scrubbing de valores: +/- repetidos de un stepper. Es una micro-interacción
// que se repite rápido, así que buscamos el tick MÁS tenue posible. En Android
// Text_Handle_Move (feedback de arrastrar el cursor) suele ser más sutil que
// Segment_Frequent_Tick; en iOS selectionAsync ya es muy ligero.
export function stepHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Text_Handle_Move);
  } else {
    Haptics.selectionAsync();
  }
}

// Algo se completó (un flujo o una tarea larga). Patrón Success nativo en ambas
// plataformas: es el feedback de "logro" y se quiere notar como tal.
export function successHaptic() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

// Aviso intencional de una acción destructiva. Un golpe único y firme (señal
// de seguridad), no el patrón de notificación Warning de iOS, que hace un
// "pum pum" doble que molesta al aparecer el diálogo.
export function warnHaptic() {
  if (isAndroid) {
    Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject);
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }
}
