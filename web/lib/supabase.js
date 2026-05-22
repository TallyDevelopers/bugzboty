import { createClient } from "@supabase/supabase-js";

// Server-only client using the service_role key. NEVER expose this to the browser.
// All data access happens in server components / route handlers.
export function getServerClient() {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: { persistSession: false },
    }
  );
}

export const BUCKET = process.env.SUPABASE_BUCKET || "discord-snatched";
