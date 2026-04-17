import Constants from "expo-constants";

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;
const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? extra.EXPO_PUBLIC_SUPABASE_URL ?? "").trim();
const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? extra.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

export const env = {
  supabaseUrl,
  supabaseAnonKey,
};

export const hasSupabaseConfig = Boolean(env.supabaseUrl && env.supabaseAnonKey);

export function isSupabaseEnabled() {
  return hasSupabaseConfig;
}

export function getBackendMode() {
  if (!hasSupabaseConfig) return "demo-missing-config" as const;
  return "supabase" as const;
}

export function getSupabaseHost() {
  if (!env.supabaseUrl) return null;
  try {
    return new URL(env.supabaseUrl).host;
  } catch {
    return env.supabaseUrl;
  }
}
