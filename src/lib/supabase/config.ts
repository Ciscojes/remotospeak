export interface SupabasePublicConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  const isConfigured =
    url.startsWith("https://") && anonKey.length > 20;

  return {
    url,
    anonKey,
    isConfigured,
  };
}
