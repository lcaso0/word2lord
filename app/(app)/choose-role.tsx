import { useRouter } from "expo-router";
import { Button, Text } from "react-native-paper";
import { AppScreen, RouteTile, ScreenHeader, SectionCard } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";
import { AccountType } from "@/src/types/domain";

export default function ChooseRoleScreen() {
  const { user, refresh } = useRequireSignedIn();
  const router = useRouter();

  async function choose(accountType: AccountType) {
    if (!user) return;
    await repository.setAccountType(user.id, accountType);
    await refresh();
    router.replace("/(app)/home");
  }

  return (
    <AppScreen>
      <ScreenHeader
        title="Choose your role"
        subtitle="The role controls which flows you see. It replaces the old first-screen account-type prompt with a native setup step."
        backHref="/(public)/welcome"
      />
      <SectionCard title="Available roles">
        <RouteTile title="Student" subtitle="Join a class, learn daily words, and take exams." action={() => choose("student")} />
        <RouteTile title="Teacher" subtitle="Create and manage groups, dates, and student progress." action={() => choose("teacher")} tone="secondary" />
        <RouteTile title="Self education" subtitle="Reserved for the future. It stays here to preserve the original product direction." action={() => choose("self")} tone="tertiary" />
        <Text>If your account email contains “admin”, the admin catalog route is also available.</Text>
        <Button mode="text" onPress={() => router.replace("/(public)/welcome")}>
          Back
        </Button>
      </SectionCard>
    </AppScreen>
  );
}
