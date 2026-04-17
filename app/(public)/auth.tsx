import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, SegmentedButtons, Snackbar, Text, TextInput } from "react-native-paper";
import { AppScreen, Hero, SectionCard } from "@/src/components/ui";
import { getBackendMode, getSupabaseHost } from "@/src/lib/env";
import { repository } from "@/src/lib/repository";
import { useAppSession } from "@/src/providers/app-providers";

export default function AuthScreen() {
  const router = useRouter();
  const { refresh, sessionError, clearSessionError } = useAppSession();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const backendMode = getBackendMode();
  const supabaseHost = getSupabaseHost();

  async function submit() {
    try {
      setLoading(true);
      if (mode === "signup") {
        await repository.signUp(email.trim(), password, fullName.trim());
      } else {
        await repository.signIn(email.trim(), password);
      }
      await refresh();
      router.replace("/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppScreen>
      <Hero
        eyebrow="Auth"
        title={mode === "signin" ? "Welcome back" : "Start from a clean slate"}
        subtitle="Supabase auth is supported when the backend is reachable. If the configured backend cannot be reached, the app will show the connection failure directly."
      />
      <SectionCard title="Account">
        <Text variant="bodyMedium">
          {backendMode === "supabase"
            ? `Backend: Supabase (${supabaseHost ?? "configured"})`
            : "Backend: local demo mode. No Supabase credentials are active in the running app."}
        </Text>
        <SegmentedButtons
          value={mode}
          onValueChange={(value) => setMode(value as "signin" | "signup")}
          buttons={[
            { value: "signin", label: "Sign in" },
            { value: "signup", label: "Create" },
          ]}
        />
        {mode === "signup" ? <TextInput mode="outlined" label="Full name" value={fullName} onChangeText={setFullName} /> : null}
        <TextInput mode="outlined" label="Email" autoCapitalize="none" value={email} onChangeText={setEmail} />
        <TextInput mode="outlined" label="Password" secureTextEntry value={password} onChangeText={setPassword} />
        <Button mode="contained" loading={loading} onPress={submit}>
          {mode === "signin" ? "Sign in" : "Create account"}
        </Button>
      </SectionCard>
      <Snackbar visible={Boolean(message ?? sessionError)} onDismiss={() => { setMessage(null); clearSessionError(); }}>
        {message ?? sessionError}
      </Snackbar>
    </AppScreen>
  );
}
