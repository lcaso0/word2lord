import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppScreen, EmptyState, RouteTile, ScreenHeader, SectionCard, StatChip } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";
import { formatFullDate } from "@/src/utils/date";
import { Button, Chip, Text, TextInput } from "react-native-paper";

export default function StudentGroupScreen() {
  const { user } = useRequireSignedIn();
  const [groupCode, setGroupCode] = useState("");
  const [message, setMessage] = useState("");
  const snapshotQuery = useQuery({
    queryKey: ["student-group-snapshot", user?.id],
    queryFn: () => repository.getStudentSnapshot(user!.id),
    enabled: Boolean(user),
  });

  async function unlockBook(book: number) {
    await repository.unlockBook(user!.id, book);
    await snapshotQuery.refetch();
  }

  async function joinGroup() {
    try {
      await repository.joinGroup(user!.id, groupCode.trim());
      setMessage("Group joined successfully.");
      await snapshotQuery.refetch();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to join group.");
    }
  }

  async function leaveGroup() {
    await repository.leaveGroup(user!.id);
    await snapshotQuery.refetch();
  }

  return (
    <AppScreen>
      <ScreenHeader title="Group and bookshelf" subtitle="Group joining, leaving, and book gating stay in place even though payment is omitted for now." backHref="/(app)/home" />
      {!snapshotQuery.data?.group ? (
        <>
          <SectionCard title="Join a group" subtitle="Enter the six-character code from your teacher.">
            <TextInput mode="outlined" value={groupCode} onChangeText={setGroupCode} autoCapitalize="characters" label="Group code" />
            <Button mode="contained" onPress={joinGroup}>
              Join group
            </Button>
            {message ? <Text>{message}</Text> : null}
          </SectionCard>
          <SectionCard title="My books" subtitle="Payment is disabled in this rebuild, so books can be unlocked for free.">
            {Array.from({ length: 6 }, (_, index) => index + 1).map((book) => {
              const unlocked = snapshotQuery.data?.bookAccess.some((item) => item.book === book);
              return (
                <RouteTile
                  key={book}
                  title={`Book ${book}`}
                  subtitle={unlocked ? "Unlocked" : "Tap to unlock access"}
                  action={() => (!unlocked ? unlockBook(book) : undefined)}
                  tone={unlocked ? "secondary" : "tertiary"}
                />
              );
            })}
          </SectionCard>
        </>
      ) : (
        <SectionCard title={snapshotQuery.data.group.name} subtitle={`Code ${snapshotQuery.data.group.code}`}>
          <StatChip label="Book" value={snapshotQuery.data.group.book} />
          <StatChip label="Start" value={formatFullDate(snapshotQuery.data.group.startDate)} />
          <StatChip label="End" value={formatFullDate(snapshotQuery.data.group.endDate)} />
          <Text>Members</Text>
          {snapshotQuery.data.members.map((member) => (
            <Chip key={member.id}>{member.fullName}</Chip>
          ))}
          <Button mode="outlined" onPress={leaveGroup}>
            Leave group
          </Button>
        </SectionCard>
      )}
      <EmptyState title="Support" body="word2lord2023@gmail.com · Word2Lord helps students learn five words a day and measure progress week by week." />
    </AppScreen>
  );
}
