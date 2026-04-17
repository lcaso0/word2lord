import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { PropsWithChildren, createContext, useContext, useEffect, useMemo, useState } from "react";
import { PaperProvider } from "react-native-paper";
import { repository } from "@/src/lib/repository";
import { appStorage } from "@/src/lib/storage";
import { darkTheme, lightTheme } from "@/src/theme";
import { AppProfile, SessionUser } from "@/src/types/domain";

type SessionContextValue = {
  booting: boolean;
  user: SessionUser | null;
  profile: AppProfile | null;
  sessionError: string | null;
  mode: "light" | "dark";
  setMode: (mode: "light" | "dark") => Promise<void>;
  refresh: () => Promise<void>;
  clearSessionError: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);
const queryClient = new QueryClient();
const THEME_KEY = "word2lord-theme";

export function AppProviders({ children }: PropsWithChildren) {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState<AppProfile | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [mode, setModeState] = useState<"light" | "dark">("dark");
  async function refresh() {
    try {
      const currentUser = await repository.getSession();
      setUser(currentUser);
      setProfile(currentUser ? await repository.getProfile(currentUser.id) : null);
      setSessionError(null);
    } catch (error) {
      setUser(null);
      setProfile(null);
      setSessionError(error instanceof Error ? error.message : "Failed to refresh session.");
      throw error;
    }
  }

  useEffect(() => {
    void (async () => {
      const savedMode = await appStorage.getItem(THEME_KEY);
      if (savedMode === "light" || savedMode === "dark") setModeState(savedMode);
      try {
        await refresh();
      } catch {
        // Surface startup connectivity/auth issues through app UI instead of LogBox.
      }
      setBooting(false);
    })();
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      booting,
      user,
      profile,
      sessionError,
      mode,
      setMode: async (nextMode) => {
        setModeState(nextMode);
        await appStorage.setItem(THEME_KEY, nextMode);
      },
      refresh,
      clearSessionError: () => setSessionError(null),
    }),
    [booting, mode, profile, sessionError, user],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SessionContext.Provider value={value}>
        <PaperProvider theme={mode === "dark" ? darkTheme : lightTheme}>{children}</PaperProvider>
      </SessionContext.Provider>
    </QueryClientProvider>
  );
}

export function useAppSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useAppSession must be used inside AppProviders.");
  return context;
}

export function useRequireSignedIn() {
  const session = useAppSession();
  const router = useRouter();

  useEffect(() => {
    if (!session.booting && !session.user) {
      router.replace("/(public)/welcome");
    }
  }, [router, session.booting, session.user]);

  return session;
}
