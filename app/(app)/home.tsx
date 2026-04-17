import { useRouter } from "expo-router";
import { View } from "react-native";
import { Avatar, Button, Switch, Text } from "react-native-paper";
import { AppScreen, Hero, RouteTile, SectionCard, StatChip } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";

export default function HomeScreen() {
  const { user, profile, mode, setMode, refresh } = useRequireSignedIn();
  const router = useRouter();

  async function signOut() {
    await repository.signOut();
    await refresh();
    router.replace("/(public)/welcome");
  }

  return (
    <AppScreen>
      <Hero
        eyebrow={profile?.accountType?.toUpperCase() ?? "ACCOUNT"}
        title={`Hello, ${profile?.fullName ?? "learner"}`}
        subtitle="A native rebuild with role-based dashboards, Supabase-backed data, and a cleaner architecture than the original project."
      />
      <SectionCard title="Settings">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          {profile?.avatarUrl ? (
            <Avatar.Image size={56} source={{ uri: profile.avatarUrl }} />
          ) : (
            <Avatar.Text size={56} label={(profile?.fullName ?? user?.email ?? "U").slice(0, 2).toUpperCase()} />
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="titleMedium">{profile?.fullName ?? "Learner"}</Text>
            <Text style={{ opacity: 0.7 }}>{user?.email ?? ""}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text>Dark mode</Text>
          <Switch value={mode === "dark"} onValueChange={(enabled) => setMode(enabled ? "dark" : "light")} />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <StatChip label="Email" value={user?.email ?? ""} />
          {profile?.accountType ? <StatChip label="Role" value={profile.accountType} /> : null}
          {profile?.isAdmin ? <StatChip label="Admin" value="enabled" /> : null}
        </View>
        <Button mode="contained-tonal" onPress={() => router.push("/(app)/settings" as never)}>
          Open profile settings
        </Button>
      </SectionCard>
      {profile?.accountType === "student" ? (
        <SectionCard title="Student">
          <RouteTile title="Today's words" subtitle="Study the five assigned words for the current class day." action={() => router.push("/(app)/student/today")} />
          <RouteTile title="Practice" subtitle="Take the daily quiz with resumable progress and saved best score." action={() => router.push("/(app)/student/practice")} tone="secondary" />
          <RouteTile title="Weekly exams" subtitle="Unlock each exam only after all seven daily practices are completed." action={() => router.push("/(app)/student/exams")} tone="tertiary" />
          <RouteTile title="Past days" subtitle="Review prior weeks, revisit words, and re-practice old days." action={() => router.push("/(app)/student/history")} />
          <RouteTile title="Group and bookshelf" subtitle="Join or leave a group, inspect members, and unlock books without payment for now." action={() => router.push("/(app)/student/group")} tone="secondary" />
        </SectionCard>
      ) : null}
      {profile?.accountType === "teacher" ? (
        <SectionCard title="Teacher">
          <RouteTile title="Groups" subtitle="Create groups, update date ranges, view words by day, and inspect member results." action={() => router.push("/(app)/teacher/groups")} />
        </SectionCard>
      ) : null}
      {profile?.accountType === "self" ? (
        <SectionCard title="Self education">
          <Text>The standalone learning path is still intentionally unimplemented, matching the original product scope.</Text>
        </SectionCard>
      ) : null}
      {profile?.isAdmin ? (
        <SectionCard title="Admin">
          <RouteTile title="Word catalog" subtitle="Create, edit, filter, and delete vocabulary items across all books." action={() => router.push("/(app)/admin/words")} tone="tertiary" />
        </SectionCard>
      ) : null}
      <SectionCard title="Help">
        <Button mode="contained-tonal" onPress={() => router.push("/(app)/support")}>
          Support and app info
        </Button>
        <Button mode="outlined" onPress={signOut}>
          Sign out
        </Button>
      </SectionCard>
    </AppScreen>
  );
}
