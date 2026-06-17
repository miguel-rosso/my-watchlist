import { Star } from 'lucide-react-native';

import { useThemeColors } from '@/theme/use-theme-colors';
import { PressableScale } from './pressable-scale';

// Gold star toggle (filled when active).
export function StarButton({ active, onPress }: { active: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <PressableScale onPress={onPress} scaleAmount={0.18} style={{ padding: 5 }} hitSlop={6}>
      <Star size={19} color={active ? colors.primary : colors.onSurfaceFaint} fill={active ? colors.primary : 'transparent'} strokeWidth={1.5} />
    </PressableScale>
  );
}
