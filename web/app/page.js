import { getServerClient, BUCKET } from "../lib/supabase";
import Archive from "./Archive";

export const dynamic = "force-dynamic";

function getTimeZoneOffset(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const localTime = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    Number(values.hour),
    Number(values.minute),
    Number(values.second)
  );

  return localTime - date.getTime();
}

function getTodayWindow(timeZone = "America/Los_Angeles") {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const localMidnight = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day)
  );
  const start = new Date(localMidnight - getTimeZoneOffset(new Date(localMidnight), timeZone));
  const tomorrowMidnight = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day) + 1
  );
  const end = new Date(tomorrowMidnight - getTimeZoneOffset(new Date(tomorrowMidnight), timeZone));

  return { start: start.toISOString(), end: end.toISOString() };
}

export default async function Home({ searchParams }) {
  const params = await searchParams;
  const tab = params.tab === "images" ? "images" : "all";
  const search = typeof params.search === "string" ? params.search.trim().slice(0, 80) : "";
  const page = Math.max(1, parseInt(params.page ?? "1", 10));
  const limit = 100;
  const offset = (page - 1) * limit;

  const supabase = getServerClient();

  let query = supabase
    .from("snatched_messages")
    .select("*", { count: "exact" })
    .order("sent_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (tab === "images") {
    query = query.not("attachments", "eq", "[]").not("attachments", "is", null);
  }

  if (search) {
    query = query.ilike("content", `%${search}%`);
  }

  const { data: messages, error, count } = await query;
  const { start, end } = getTodayWindow();
  const { data: todaysMessages } = await supabase
    .from("snatched_messages")
    .select("author_id, author_name")
    .gte("sent_at", start)
    .lt("sent_at", end)
    .limit(1000);

  if (error) {
    return (
      <main style={{ padding: 32 }}>
        <h1>Bunny Snatcher</h1>
        <p style={{ color: "#ff8080" }}>Error: {error.message}</p>
      </main>
    );
  }

  const paths = [];
  for (const m of messages ?? []) {
    for (const a of m.attachments ?? []) {
      if (
        typeof a.content_type === "string" &&
        a.content_type.startsWith("image/") &&
        a.content_type !== "image/gif"
      ) {
        paths.push(a.storage_path);
      }
    }
    if (tab === "all") {
      for (const a of m.attachments ?? []) {
        if (a.content_type !== "image/gif" && !paths.includes(a.storage_path)) {
          paths.push(a.storage_path);
        }
      }
    }
  }

  const todayCounts = Object.values(
    (todaysMessages ?? []).reduce((counts, message) => {
      const key = message.author_id || message.author_name || "unknown";
      if (!counts[key]) {
        counts[key] = {
          author_id: message.author_id,
          author_name: message.author_name || "Unknown user",
          count: 0,
        };
      }
      counts[key].count += 1;
      return counts;
    }, {})
  ).sort((a, b) => b.count - a.count || a.author_name.localeCompare(b.author_name));

  const signed = {};
  if (paths.length) {
    const { data: urls } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths, 60 * 60);
    for (const u of urls ?? []) {
      if (u.signedUrl) signed[u.path] = u.signedUrl;
    }
  }

  return (
    <Archive
      messages={messages ?? []}
      signed={signed}
      tab={tab}
      page={page}
      total={count ?? 0}
      limit={limit}
      todayCounts={todayCounts}
      search={search}
    />
  );
}
