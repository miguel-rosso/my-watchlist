import { Link, Stack } from 'expo-router';
import { ScrollView, Text } from 'react-native';

import { useStrings } from '@/i18n/use-strings';

export default function NotFoundScreen() {
  const { t } = useStrings();
  return (
    <>
      <Stack.Screen options={{ title: t.notFoundTitle }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="flex-1 items-center justify-center gap-4 bg-background"
      >
        <Text className="text-2xl font-bold text-on-surface">{t.notFoundTitle}</Text>
        <Link href="/" className="rounded-lg bg-primary px-6 py-3">
          <Text className="font-semibold text-on-primary">{t.notFoundCta}</Text>
        </Link>
      </ScrollView>
    </>
  );
}
