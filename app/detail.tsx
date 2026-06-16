import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text } from 'react-native';

export default function DetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="flex-1 items-center justify-center bg-background"
    >
      <Text className="text-2xl font-bold text-on-surface">Detail</Text>
      <Text className="mt-2 text-on-surface-muted">Item ID: {id ?? 'none'}</Text>
    </ScrollView>
  );
}
