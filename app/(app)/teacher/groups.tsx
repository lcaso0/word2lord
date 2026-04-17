import { useRouter } from "expo-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppScreen, RouteTile, ScreenHeader, SectionCard, StatChip } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";
import { formatFullDate } from "@/src/utils/date";
import { Button, TextInput } from "react-native-paper";

export default function TeacherGroupsScreen() {
  const { user } = useRequireSignedIn();
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    book: "3",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 13 * 86400000).toISOString().slice(0, 10),
  });
  const groupsQuery = useQuery({
    queryKey: ["teacher-groups", user?.id],
    queryFn: () => repository.listTeacherGroups(user!.id),
    enabled: Boolean(user),
  });

  async function createGroup() {
    await repository.createGroup(user!.id, {
      name: form.name,
      book: Number(form.book),
      startDate: form.startDate,
      endDate: form.endDate,
    });
    setForm((value) => ({ ...value, name: "" }));
    await groupsQuery.refetch();
  }

  return (
    <AppScreen>
      <ScreenHeader title="Groups" subtitle="Create groups with a fresh native form, then drill into member performance and words by date." backHref="/(app)/home" />
      <SectionCard title="Create group">
        <TextInput mode="outlined" label="Group name" value={form.name} onChangeText={(name) => setForm((value) => ({ ...value, name }))} />
        <TextInput mode="outlined" label="Book" keyboardType="number-pad" value={form.book} onChangeText={(book) => setForm((value) => ({ ...value, book }))} />
        <TextInput mode="outlined" label="Start date" value={form.startDate} onChangeText={(startDate) => setForm((value) => ({ ...value, startDate }))} />
        <TextInput mode="outlined" label="End date" value={form.endDate} onChangeText={(endDate) => setForm((value) => ({ ...value, endDate }))} />
        <Button mode="contained" onPress={createGroup}>
          Create group
        </Button>
      </SectionCard>
      {groupsQuery.data?.map((group) => (
        <SectionCard key={group.id} title={group.name} subtitle={`Code ${group.code}`}>
          <StatChip label="Book" value={group.book} />
          <StatChip label="Start" value={formatFullDate(group.startDate)} />
          <StatChip label="End" value={formatFullDate(group.endDate)} />
          <RouteTile
            title="Open group"
            subtitle="View members, update dates, and inspect weekly progress."
            action={() => router.push(`/(app)/teacher/group/${group.id}`)}
          />
        </SectionCard>
      ))}
    </AppScreen>
  );
}
