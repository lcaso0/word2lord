import { useQuery } from "@tanstack/react-query";
import { AppScreen, EmptyState, ScreenHeader, SectionCard, StatChip } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";
import { formatFullDate, getGroupDayNumber, getGroupStatus } from "@/src/utils/date";
import { Card, Text } from "react-native-paper";

export default function TodayWordsScreen() {
  const { user } = useRequireSignedIn();
  const snapshotQuery = useQuery({
    queryKey: ["student-snapshot", user?.id],
    queryFn: () => repository.getStudentSnapshot(user!.id),
    enabled: Boolean(user),
  });

  const group = snapshotQuery.data?.group ?? null;
  const day = group ? getGroupDayNumber(group) : 0;
  const wordsQuery = useQuery({
    queryKey: ["today-words", group?.id, day],
    queryFn: () => repository.getWordsForDay(group!.book, day),
    enabled: Boolean(group && day > 0 && getGroupStatus(group) === "active"),
  });

  return (
    <AppScreen>
      <ScreenHeader
        title="Today's words"
        subtitle="A cleaner native study view for the same daily five-word rhythm."
        backHref="/(app)/home"
      />
      {!group ? (
        <EmptyState title="No group yet" body="Join a teacher group first from the Group and bookshelf screen." />
      ) : getGroupStatus(group) !== "active" ? (
        <EmptyState
          title={getGroupStatus(group) === "pending" ? "Class has not started" : "Class has ended"}
          body={`${group.name} runs from ${formatFullDate(group.startDate)} to ${formatFullDate(group.endDate)}.`}
        />
      ) : (
        <>
          <SectionCard title={group.name} subtitle={`Book ${group.book} · Day ${day}`}>
            <StatChip label="Start" value={formatFullDate(group.startDate)} />
            <StatChip label="End" value={formatFullDate(group.endDate)} />
          </SectionCard>
          {wordsQuery.data?.map((word) => (
            <Card key={word.id} style={{ borderRadius: 24 }}>
              <Card.Content style={{ gap: 8 }}>
                <Text variant="titleLarge">{word.english}</Text>
                <Text variant="titleMedium">{word.arabic}</Text>
                <Text>{word.englishMeaning}</Text>
                <Text>{word.sentence}</Text>
                {word.imageUrl ? <Text>Image is attached for quiz mode.</Text> : null}
              </Card.Content>
            </Card>
          ))}
        </>
      )}
    </AppScreen>
  );
}
