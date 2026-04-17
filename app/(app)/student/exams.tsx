import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppScreen, EmptyState, RouteTile, ScreenHeader, SectionCard, StatChip } from "@/src/components/ui";
import { QuizRunner } from "@/src/components/quiz-runner";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";
import { getWeekRange, getWeeksCount } from "@/src/utils/date";
import { createWeeklyExamQuestions } from "@/src/utils/practice";

export default function WeeklyExamsScreen() {
  const { user } = useRequireSignedIn();
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const snapshotQuery = useQuery({
    queryKey: ["student-exam-snapshot", user?.id],
    queryFn: () => repository.getStudentSnapshot(user!.id),
    enabled: Boolean(user),
  });

  const group = snapshotQuery.data?.group ?? null;
  const wordsQuery = useQuery({
    queryKey: ["weekly-exam-words", group?.id, selectedWeek],
    queryFn: () => repository.getWordsForWeek(group!.book, selectedWeek!),
    enabled: Boolean(group && selectedWeek),
  });

  if (!group) {
    return (
      <AppScreen>
        <ScreenHeader title="Weekly exams" subtitle="Thirty randomized questions with three attempts per week." backHref="/(app)/home" />
        <EmptyState title="No group yet" body="Join a group to unlock exams." />
      </AppScreen>
    );
  }

  if (selectedWeek && wordsQuery.data?.length) {
    return (
      <AppScreen>
        <ScreenHeader title={`Week ${selectedWeek}`} subtitle="Each attempt keeps your best score and increments the attempt counter." backHref="/(app)/student/exams" />
        <QuizRunner
          questions={createWeeklyExamQuestions(wordsQuery.data)}
          variant="exam"
          onFinish={async (score) => {
            await repository.submitWeeklyExam(user!.id, group.id, group.book, selectedWeek, score);
            setSelectedWeek(null);
            await snapshotQuery.refetch();
          }}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScreenHeader title="Weekly exams" subtitle="A week only opens when all seven daily practices are done by the student." backHref="/(app)/home" />
      {Array.from({ length: getWeeksCount(group) }, (_, index) => index + 1).map((week) => {
        const range = getWeekRange(week);
        const weekPractices = snapshotQuery.data?.practices.filter((item) => item.day >= range.startDay && item.day <= range.endDay) ?? [];
        const exam = snapshotQuery.data?.exams.find((item) => item.week === week);
        const attemptsLeft = exam ? Math.max(0, 3 - exam.attemptCount) : 3;
        const unlocked = weekPractices.length === 7;
        return (
          <SectionCard key={week} title={`Week ${week}`} subtitle={`Days ${range.startDay}-${range.endDay}`}>
            <StatChip label="Practices" value={`${weekPractices.length}/7`} />
            <StatChip label="Attempts left" value={attemptsLeft} />
            {exam ? <StatChip label="Best score" value={`${exam.score}/30`} /> : null}
            <RouteTile
              title={unlocked ? "Start exam" : "Locked"}
              subtitle={unlocked ? "Begin the randomized weekly test." : "Complete all seven practices first."}
              action={() => (unlocked && attemptsLeft > 0 ? setSelectedWeek(week) : undefined)}
              tone={unlocked ? "primary" : "secondary"}
            />
          </SectionCard>
        );
      })}
    </AppScreen>
  );
}
