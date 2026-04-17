import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppScreen, EmptyState, RouteTile, ScreenHeader, SectionCard, StatChip } from "@/src/components/ui";
import { repository } from "@/src/lib/repository";
import { formatFullDate, getWeekRange, getWeeksCount } from "@/src/utils/date";
import { Button, TextInput } from "react-native-paper";

export default function TeacherGroupDetailsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const [selectedDay, setSelectedDay] = useState("1");
  const detailsQuery = useQuery({
    queryKey: ["teacher-group-details", params.id],
    queryFn: () => repository.getTeacherGroupDetails(params.id),
    enabled: Boolean(params.id),
  });

  const group = detailsQuery.data?.group;
  const wordsQuery = useQuery({
    queryKey: ["teacher-group-day-words", group?.id, selectedDay],
    queryFn: () => repository.getWordsForDay(group!.book, Number(selectedDay)),
    enabled: Boolean(group),
  });

  if (!group) {
    return (
      <AppScreen>
        <ScreenHeader title="Group details" subtitle="Inspect one class at a time." backHref="/(app)/teacher/groups" />
        <EmptyState title="Group not found" body="This group does not exist or is no longer accessible." />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScreenHeader title={group.name} subtitle={`Code ${group.code} · Book ${group.book}`} backHref="/(app)/teacher/groups" />
      <SectionCard title="Overview">
        <StatChip label="Start" value={formatFullDate(group.startDate)} />
        <StatChip label="End" value={formatFullDate(group.endDate)} />
        <StatChip label="Members" value={detailsQuery.data?.members.length ?? 0} />
      </SectionCard>
      <SectionCard title="Members">
        {detailsQuery.data?.members.map((member) => (
          <RouteTile
            key={member.id}
            title={member.fullName}
            subtitle={`Practice entries ${
              detailsQuery.data?.practices.filter((item) => item.userId === member.id).length ?? 0
            } · Exam entries ${detailsQuery.data?.exams.filter((item) => item.userId === member.id).length ?? 0}`}
            action={() => repository.removeMember(group.id, member.id).then(() => detailsQuery.refetch())}
            tone="secondary"
          />
        ))}
      </SectionCard>
      <SectionCard title="Weekly progress">
        {Array.from({ length: getWeeksCount(group) }, (_, index) => index + 1).map((week) => {
          const range = getWeekRange(week);
          return (
            <SectionCard key={week} title={`Week ${week}`} subtitle={`Days ${range.startDay}-${range.endDay}`}>
              {detailsQuery.data?.members.map((member) => {
                const practiceItems =
                  detailsQuery.data.practices.filter(
                    (item) => item.userId === member.id && item.day >= range.startDay && item.day <= range.endDay,
                  ) ?? [];
                const exam = detailsQuery.data.exams.find((item) => item.userId === member.id && item.week === week);
                return (
                  <RouteTile
                    key={`${week}-${member.id}`}
                    title={member.fullName}
                    subtitle={`Practice days ${practiceItems.length}/7${exam ? ` · exam ${exam.score}` : ""}`}
                    action={() => undefined}
                  />
                );
              })}
            </SectionCard>
          );
        })}
      </SectionCard>
      <SectionCard title="View day words">
        <TextInput mode="outlined" label="Day number" keyboardType="number-pad" value={selectedDay} onChangeText={setSelectedDay} />
        {wordsQuery.data?.map((word) => (
          <StatChip key={word.id} label={word.english} value={word.arabic} />
        ))}
      </SectionCard>
      <Button mode="outlined" onPress={() => repository.deleteGroup(group.id)}>
        Delete group
      </Button>
    </AppScreen>
  );
}
