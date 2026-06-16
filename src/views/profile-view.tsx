import { ScrollView, Text } from 'react-native';

import { useProfileViewModel } from '@/viewmodels/use-profile-view-model';

export function ProfileView() {
  const { displayName } = useProfileViewModel();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="flex-1 items-center justify-center gap-4 bg-background"
    >
      <Text className="text-4xl font-bold text-on-surface">{displayName}</Text>
      <Text className="text-base text-on-surface-muted">Coming soon</Text>
    </ScrollView>
  );
}
