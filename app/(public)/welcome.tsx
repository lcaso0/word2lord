import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { AppScreen, Hero, SectionCard } from "@/src/components/ui";

export default function WelcomeScreen() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <AppScreen>
      <View style={[styles.masthead, { backgroundColor: theme.colors.surface }]}>
        <Text variant="displaySmall">Word2Lord</Text>
        <Text variant="bodyLarge">
          Learn five words a day, practice them with native quizzes, review old days, and run teacher-led vocabulary groups.
        </Text>
      </View>
      <Hero
        eyebrow="Fresh mobile rebuild"
        title="The same purpose, rebuilt from scratch."
        subtitle="This Expo app keeps the original product flows while replacing the old web logic, styling, and brittle state handling."
      />
      <SectionCard title="What you can do">
        <Text>Students get daily words, practice sessions, weekly exams, history review, and class membership.</Text>
        <Text>Teachers create groups, assign books and dates, inspect progress, and manage members.</Text>
        <Text>Admins manage the vocabulary catalog. Payment is intentionally excluded for now.</Text>
      </SectionCard>
      <Button mode="contained" onPress={() => router.push("/(public)/auth")}>
        Sign in or create account
      </Button>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  masthead: {
    borderRadius: 32,
    padding: 24,
    gap: 10,
  },
});
