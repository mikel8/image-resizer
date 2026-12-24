const APP_NAME = "image_resizer";

const SUPABASE_FUNCTIONS_BASE =
  "https://hqcklghtagnlihrccyqo.supabase.co/functions/v1";

const TRACK_MONETIZATION_URL = `${SUPABASE_FUNCTIONS_BASE}/track-monetization-event`;

/** Public anon key — same Supabase project as check-entitlement (optional for open functions). */
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhxY2tsZ2h0YWdubGlocmNjeXFvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyOTY5OTksImV4cCI6MjA4Mjg3Mjk5OX0.kNawv0_A4_EsHpgWNAojChMh-3x_mUflE94KFINv1X8";

const PLATFORM =
  typeof chrome !== "undefined" && chrome.runtime?.id
    ? "chrome_extension"
    : typeof navigator !== "undefined"
      ? "web"
      : "unknown";

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (SUPABASE_ANON_KEY) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

export function trackMonetizationEvent(
  eventName: string,
  metadata?: Record<string, unknown>
): void {
  try {
    const payload = {
      app: APP_NAME,
      platform: PLATFORM,
      timestamp: new Date().toISOString(),
      event: eventName,
      ...(metadata ? { metadata } : {}),
    };

    void fetch(TRACK_MONETIZATION_URL, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // fail silently
  }
}
