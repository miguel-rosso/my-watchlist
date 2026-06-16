import { Link, Stack } from 'expo-router';
import { ScrollView, Text } from 'react-native';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not Found' }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="flex-1 items-center justify-center gap-4 bg-background"
      >
        <Text className="text-2xl font-bold text-on-surface">Page not found</Text>
        <Link href="/" className="rounded-lg bg-primary px-6 py-3">
          <Text className="font-semibold text-on-primary">Go home</Text>
        </Link>
      </ScrollView>
    </>
  );
}
