import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { AppScreen, EmptyState, ScreenHeader } from "@/src/components/ui";
import { QuizRunner } from "@/src/components/quiz-runner";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";
import { getGroupDayNumber, getGroupStatus } from "@/src/utils/date";
import { createDailyPracticeQuestions } from "@/src/utils/practice";

export default function PracticeScreen() {
  const params = useLocalSearchParams<{ day?: string }>();
  const router = useRouter();
  const { user } = useRequireSignedIn();
  const snapshotQuery = useQuery({
    queryKey: ["student-practice-snapshot", user?.id],
    queryFn: () => repository.getStudentSnapshot(user!.id),
    enabled: Boolean(user),
  });

  const group = snapshotQuery.data?.group ?? null;
  const day = params.day ? Number(params.day) : group ? getGroupDayNumber(group) : 0;
  const wordsQuery = useQuery({
    queryKey: ["practice-words", group?.id, day],
    queryFn: () => repository.getWordsForDay(group!.book, day),
    enabled: Boolean(group && day > 0),
  });

  if (!group) {
    return (
      <AppScreen>
        <ScreenHeader title="Practice today's words" subtitle="Your best score is saved per day." backHref="/(app)/home" />
        <EmptyState title="No group yet" body="Join a group before starting practice." />
      </AppScreen>
    );
  }

  if (getGroupStatus(group) !== "active" && !params.day) {
    return (
      <AppScreen>
        <ScreenHeader title="Practice today's words" subtitle="Your best score is saved per day." backHref="/(app)/home" />
        <EmptyState title="Class unavailable" body="The current class is not active today." />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScreenHeader title={`Day ${day}`} subtitle={params.day ? "Review mode" : "Daily practice"} backHref="/(app)/home" />
      {wordsQuery.data?.length ? (
        <QuizRunner
          questions={createDailyPracticeQuestions(wordsQuery.data)}
          variant="daily"
          persistKey={params.day ? undefined : `practice:${group.id}:${day}`}
          onFinish={async (score) => {
            await repository.upsertDailyPractice(user!.id, group.id, group.book, day, score);
            router.replace("/(app)/home");
          }}
        />
      ) : (
        <EmptyState title="No words found" body="There are no words mapped to this day yet." />
      )}
    </AppScreen>
  );
}
