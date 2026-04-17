import { AppScreen, ScreenHeader, SectionCard } from "@/src/components/ui";
import { Text } from "react-native-paper";

export default function SupportScreen() {
  return (
    <AppScreen>
      <ScreenHeader
        title="Need help?"
        subtitle="This rebuild preserves the original support intent and app summary, while dropping the old webview sharing logic."
        backHref="/(app)/home"
      />
      <SectionCard title="Contact">
        <Text>Email: word2lord2023@gmail.com</Text>
        <Text>Purpose: daily vocabulary learning through class-based practice and weekly exams.</Text>
        <Text>Stack: Expo, pnpm, Supabase auth/database/storage, React Query, and React Native Paper.</Text>
      </SectionCard>
    </AppScreen>
  );
}
