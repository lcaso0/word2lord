import { Redirect } from "expo-router";
import { LoadingPane } from "@/src/components/ui";
import { useAppSession } from "@/src/providers/app-providers";

export default function IndexScreen() {
  const { booting, user, profile } = useAppSession();

  if (booting) return <LoadingPane text="Opening Word2Lord..." />;
  if (!user) return <Redirect href="/(public)/welcome" />;
  if (!profile?.accountType) return <Redirect href="/(app)/choose-role" />;
  return <Redirect href="/(app)/home" />;
}
