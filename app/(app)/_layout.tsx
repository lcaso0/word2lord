import { Stack } from "expo-router";

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="choose-role" />
      <Stack.Screen name="home" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="support" />
      <Stack.Screen name="student/today" />
      <Stack.Screen name="student/practice" />
      <Stack.Screen name="student/exams" />
      <Stack.Screen name="student/history" />
      <Stack.Screen name="student/group" />
      <Stack.Screen name="teacher/groups" />
      <Stack.Screen name="teacher/group/[id]" />
      <Stack.Screen name="admin/words" />
    </Stack>
  );
}
