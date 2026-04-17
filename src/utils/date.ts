import {
  addDays,
  differenceInCalendarDays,
  endOfDay,
  format,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
} from "date-fns";
import { StudyGroup } from "@/src/types/domain";

export function formatDateLabel(value: string | Date) {
  return format(typeof value === "string" ? parseISO(value) : value, "EEE, MMM d");
}

export function formatFullDate(value: string | Date) {
  return format(typeof value === "string" ? parseISO(value) : value, "MMMM d, yyyy");
}

export function getGroupDayNumber(group: StudyGroup, now = new Date()) {
  const start = parseISO(group.startDate);
  return differenceInCalendarDays(now, start) + 1;
}

export function getGroupStatus(group: StudyGroup, now = new Date()) {
  const start = parseISO(group.startDate);
  const end = endOfDay(parseISO(group.endDate));
  if (isBefore(now, start) && !isSameDay(now, start)) return "pending";
  if (isAfter(now, end)) return "ended";
  return "active";
}

export function daysUntil(date: string, now = new Date()) {
  return differenceInCalendarDays(parseISO(date), now);
}

export function getTotalGroupDays(group: StudyGroup) {
  return differenceInCalendarDays(parseISO(group.endDate), parseISO(group.startDate)) + 1;
}

export function getWeeksCount(group: StudyGroup) {
  return Math.ceil(getTotalGroupDays(group) / 7);
}

export function getWeekRange(week: number) {
  const startDay = (week - 1) * 7 + 1;
  const endDay = week * 7;
  return { startDay, endDay };
}

export function getDayDate(group: StudyGroup, day: number) {
  return addDays(parseISO(group.startDate), day - 1);
}
