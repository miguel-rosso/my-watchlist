import { Link } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useHomeViewModel } from '@/viewmodels/use-home-view-model';

export function HomeView() {
  const { counter, increment, decrement, reset } = useHomeViewModel();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="flex-1 items-center justify-center gap-8 bg-background"
    >
      <Text style={{ fontVariant: ['tabular-nums'] }} className="text-4xl font-bold text-on-surface">
        Counter: {counter}
      </Text>

      <View className="flex-row gap-4">
        <Pressable onPress={decrement} className="rounded-lg bg-error-container px-6 py-3 active:opacity-70">
          <Text className="text-lg font-semibold text-error">-</Text>
        </Pressable>

        <Pressable
          onPress={reset}
          className="rounded-lg border border-divider bg-surface-container px-6 py-3 active:opacity-70"
        >
          <Text className="text-lg font-semibold text-on-surface">Reset</Text>
        </Pressable>

        <Pressable onPress={increment} className="rounded-lg bg-success-container px-6 py-3 active:opacity-70">
          <Text className="text-lg font-semibold text-success">+</Text>
        </Pressable>
      </View>

      <Link
        href={{ pathname: '/detail', params: { id: '42' } }}
        className="mt-4 rounded-lg bg-primary px-6 py-3"
      >
        <Text className="font-semibold text-on-primary">Push to Detail</Text>
      </Link>
    </ScrollView>
  );
}
