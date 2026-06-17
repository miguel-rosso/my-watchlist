import { useEffect } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { EASE_BEZIER, fonts } from '@/theme/tokens';

// The rolling-digit price — THE signature motion. Each digit is a 0–9 vertical strip that
// translateY-rolls to its new value (550ms, house easing). Non-digits (., ,) render static.
// Reanimated uses .get()/.set() (React Compiler is on).
const EASE = Easing.bezier(...EASE_BEZIER);
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function Digit({ value, lineHeight, style }: { value: number; lineHeight: number; style: TextStyle }) {
  const y = useSharedValue(-value * lineHeight);
  useEffect(() => {
    y.set(withTiming(-value * lineHeight, { duration: 550, easing: EASE }));
  }, [value, lineHeight, y]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <View style={{ height: lineHeight, overflow: 'hidden' }}>
      <Animated.View style={anim}>
        {DIGITS.map((d) => (
          <Text key={d} style={[style, { height: lineHeight, lineHeight }]}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

export function Odometer({
  value,
  color,
  fontSize = 14.5,
  weight = 'semibold',
  lineHeight: lineHeightProp,
  letterSpacing,
}: {
  /** pre-formatted, e.g. "67,234.18" */
  value: string;
  color: string;
  fontSize?: number;
  weight?: keyof typeof fonts.grotesk;
  /** override the digit-strip height; defaults to fontSize * 1.18 */
  lineHeight?: number;
  letterSpacing?: number;
}) {
  const lineHeight = lineHeightProp ?? Math.round(fontSize * 1.18);
  const base: TextStyle = {
    fontFamily: fonts.grotesk[weight],
    fontSize,
    color,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    letterSpacing,
    // Android clips baseline glyphs (notably ".") when an explicit lineHeight is tighter than the
    // font's line box AND includeFontPadding adds top padding. Dropping it aligns metrics with iOS.
    // (No-op on iOS, where the prop is ignored.)
    includeFontPadding: false,
  };
  return (
    <View style={[styles.row, { height: lineHeight }]}>
      {value.split('').map((ch, i) =>
        ch >= '0' && ch <= '9' ? (
          <Digit key={i} value={+ch} lineHeight={lineHeight} style={base} />
        ) : (
          // Non-digit chars (., ,) share the digit strips' exact lineHeight box so they never clip.
          <Text key={i} style={[base, { height: lineHeight, lineHeight }]}>
            {ch}
          </Text>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' } });
