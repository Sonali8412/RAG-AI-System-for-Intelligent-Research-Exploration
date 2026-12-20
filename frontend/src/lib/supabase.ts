const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

function isPlaceholder(value: string): boolean {
  const cleaned = value.trim();
  return (
    !cleaned ||
    cleaned.startsWith("your-") ||
    cleaned.includes("your-project") ||
    cleaned.includes("your-supabase")
  );
}

export const supabaseUrl = rawUrl.trim().replace(/\/$/, "");
export const supabaseAnonKey = rawAnonKey.trim();
export const isSupabaseAuthEnabled =
  /^https?:\/\//.test(supabaseUrl) && !isPlaceholder(supabaseAnonKey);

export function supabaseHeaders(accessToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: supabaseAnonKey,
    "Content-Type": "application/json",
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
}
