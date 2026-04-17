import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { AppScreen, EmptyState, RouteTile, ScreenHeader, SectionCard, StatChip } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { useRequireSignedIn } from "@/src/providers/app-providers";
import { formatDateLabel, getDayDate, getWeekRange, getWeeksCount } from "@/src/utils/date";

export default function HistoryScreen() {
  const { user } = useRequireSignedIn();
  const router = useRouter();
  const snapshotQuery = useQuery({
    queryKey: ["student-history-snapshot", user?.id],
    queryFn: () => repository.getStudentSnapshot(user!.id),
    enabled: Boolean(user),
  });

  const group = snapshotQuery.data?.group ?? null;
  if (!group) {
    return (
      <AppScreen>
        <ScreenHeader title="Past days" subtitle="Review earlier weeks and reuse the same practice engine for old days." backHref="/(app)/home" />
        <EmptyState title="No group yet" body="Join a group first." />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScreenHeader title="Past days" subtitle="Weekly summaries mirror the old app, but the UI is native and more readable." backHref="/(app)/home" />
      {Array.from({ length: getWeeksCount(group) }, (_, index) => index + 1).map((week) => {
        const range = getWeekRange(week);
        const practices = snapshotQuery.data?.practices.filter((item) => item.day >= range.startDay && item.day <= range.endDay) ?? [];
        const total = practices.reduce((sum, item) => sum + item.score, 0);
        const average = practices.length === 7 ? Math.round(total / 7) : "locked";
        const exam = snapshotQuery.data?.exams.find((item) => item.week === week);
        return (
          <SectionCard key={week} title={`Week ${week}`} subtitle={`Days ${range.startDay}-${range.endDay}`}>
            <StatChip label="Practice avg" value={average} />
            {exam ? <StatChip label="Exam" value={exam.score} /> : null}
            {Array.from({ length: 7 }, (_, offset) => range.startDay + offset).map((day) => {
              const practice = snapshotQuery.data?.practices.find((item) => item.day === day);
              return (
                <RouteTile
                  key={`${week}-${day}`}
                  title={`Day ${day}`}
                  subtitle={`${formatDateLabel(getDayDate(group, day))}${practice ? ` · score ${practice.score}` : ""}`}
                  action={() => router.push({ pathname: "/(app)/student/practice", params: { day } })}
                  tone={practice ? "secondary" : "tertiary"}
                />
              );
            })}
          </SectionCard>
        );
      })}
    </AppScreen>
  );
}
