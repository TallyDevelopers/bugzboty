"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

const QUICK_FILTERS = ["Pussy", "Cum", "horny", "sony", "sex", "Lebanese"];

function isImage(ct) {
  return typeof ct === "string" && ct.startsWith("image/") && ct !== "image/gif";
}

function isGif(attachment) {
  return (
    attachment?.content_type === "image/gif" ||
    attachment?.filename?.toLowerCase().endsWith(".gif")
  );
}

function formatSentAt(sentAt) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date(sentAt));
}

export default function Archive({ messages, signed, tab, page, total, limit, todayCounts, search }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchText, setSearchText] = useState(search ?? "");
  const [activeTab, setActiveTab] = useState(tab);
  const [activeSearch, setActiveSearch] = useState(search ?? "");
  const totalPages = Math.ceil(total / limit);

  useEffect(() => {
    setActiveTab(tab);
    setActiveSearch(search ?? "");
    setSearchText(search ?? "");
  }, [search, tab]);

  useEffect(() => {
    router.prefetch("/?tab=all&page=1");
    router.prefetch("/?tab=images&page=1");
    for (const term of QUICK_FILTERS) {
      router.prefetch(`/?tab=${tab}&page=1&search=${encodeURIComponent(term)}`);
    }
  }, [router, tab]);

  function go(newTab, newPage, newSearch = searchText) {
    const params = new URLSearchParams();
    params.set("tab", newTab);
    params.set("page", String(newPage));
    if (newSearch.trim()) params.set("search", newSearch.trim());
    setActiveTab(newTab);
    setActiveSearch(newSearch.trim());
    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  }

  function submitSearch(event) {
    event.preventDefault();
    go(tab, 1, searchText);
  }

  function applyQuickFilter(term) {
    setSearchText(term);
    go(tab, 1, term);
  }

  function clearSearch() {
    setSearchText("");
    go(tab, 1, "");
  }

  return (
    <main style={{ maxWidth: 780, margin: "0 auto", padding: "32px 20px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26 }}>bunny ⊹ archive</h1>
          <p style={{ color: "#9a9aa6", marginTop: 4, fontSize: 13 }}>
            {total} message{total === 1 ? "" : "s"} snatched
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <span style={{ color: "#9a9aa6", fontSize: 11, lineHeight: 1.2, textAlign: "right" }}>
            powered by<br />Mosaad
          </span>
          <img
            src="/mosaad-logo.jpg"
            alt="Mosaad logo"
            style={{ width: 42, height: 42, borderRadius: "50%", objectFit: "cover", border: "1px solid #26262e", background: "#fff" }}
          />
        </div>
      </header>

      <section
        style={{
          border: "1px solid #26262e",
          borderRadius: 8,
          padding: 14,
          marginBottom: 20,
          background: "#15151a",
        }}
      >
        <h2 style={{ margin: "0 0 10px", fontSize: 15, color: "#e8e8ec" }}>
          Today by user
        </h2>
        {(todayCounts ?? []).length === 0 ? (
          <p style={{ color: "#9a9aa6", margin: 0, fontSize: 13 }}>No messages today.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {todayCounts.map((user) => (
              <div
                key={user.author_id || user.author_name}
                style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13 }}
              >
                <span style={{ color: "#e8e8ec", overflowWrap: "anywhere" }}>{user.author_name}</span>
                <strong style={{ color: "#c9b8ff", whiteSpace: "nowrap" }}>
                  {user.count} message{user.count === 1 ? "" : "s"}
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <form onSubmit={submitSearch} style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search messages"
            style={{
              flex: 1,
              minWidth: 0,
              padding: "9px 11px",
              borderRadius: 8,
              border: "1px solid #26262e",
              background: "#101014",
              color: "#e8e8ec",
              fontSize: 13,
            }}
          />
          <button
            type="submit"
            style={{ padding: "9px 14px", borderRadius: 8, border: "1px solid #7c5cfc", background: "#7c5cfc22", color: "#c9b8ff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
          >
            {isPending ? "Searching" : "Search"}
          </button>
          {activeSearch && (
            <button
              type="button"
              onClick={clearSearch}
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #26262e", background: "transparent", color: "#9a9aa6", cursor: "pointer", fontSize: 13 }}
            >
              Clear
            </button>
          )}
        </div>
        <p style={{ color: "#9a9aa6", margin: "8px 0 0", fontSize: 12 }}>
          Use the quick filters below to jump straight to common searches.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {QUICK_FILTERS.map((term) => (
            <button
              type="button"
              key={term}
              onClick={() => applyQuickFilter(term)}
              style={{
                padding: "6px 10px",
                borderRadius: 8,
                border: "1px solid",
                borderColor: activeSearch.toLowerCase() === term.toLowerCase() ? "#7c5cfc" : "#26262e",
                background: activeSearch.toLowerCase() === term.toLowerCase() ? "#7c5cfc22" : "transparent",
                color: activeSearch.toLowerCase() === term.toLowerCase() ? "#c9b8ff" : "#9a9aa6",
                cursor: "pointer",
                fontSize: 12,
              }}
            >
              {term}
            </button>
          ))}
        </div>
      </form>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {["all", "images"].map((t) => (
          <button
            key={t}
            onClick={() => go(t, 1)}
            style={{
              padding: "7px 18px",
              borderRadius: 8,
              border: "1px solid",
              borderColor: activeTab === t ? "#7c5cfc" : "#26262e",
              background: activeTab === t ? "#7c5cfc22" : "transparent",
              color: activeTab === t ? "#c9b8ff" : "#9a9aa6",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: activeTab === t ? 600 : 400,
            }}
          >
            {t === "all" ? "All Messages" : "Images Only"}
          </button>
        ))}
      </div>

      {/* Messages */}
      {isPending && (
        <p style={{ color: "#c9b8ff", margin: "0 0 12px", fontSize: 12 }}>
          Updating results...
        </p>
      )}
      {messages.length === 0 && (
        <p style={{ color: "#9a9aa6" }}>{search ? "No matching messages." : "Nothing here yet."}</p>
      )}

      {tab === "images" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10, opacity: isPending ? 0.65 : 1 }}>
          {messages.flatMap((m) =>
            (m.attachments ?? [])
              .filter((a) => isImage(a.content_type) && signed[a.storage_path])
              .map((a) => (
                <a key={a.storage_path} href={signed[a.storage_path]} target="_blank" rel="noreferrer">
                  <img
                    src={signed[a.storage_path]}
                    alt={a.filename}
                    style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 10, display: "block" }}
                  />
                </a>
              ))
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, opacity: isPending ? 0.65 : 1 }}>
          {messages.map((m) => (
            <article
              key={m.id}
              style={{ background: "#1a1a20", border: "1px solid #26262e", borderRadius: 14, padding: 16 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#9a9aa6", marginBottom: 8 }}>
                <span>
                  <strong style={{ color: "#e8e8ec" }}>{m.author_name}</strong>
                  {m.channel_name ? ` · #${m.channel_name}` : ""}
                </span>
                <time>{formatSentAt(m.sent_at)}</time>
              </div>

              {m.content && (
                <p style={{ margin: "0 0 10px", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{m.content}</p>
              )}

              {(m.attachments ?? []).length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 8 }}>
                  {m.attachments.map((a) => {
                    if (isGif(a)) {
                      return (
                        <div
                          key={a.storage_path || a.filename}
                          style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 72, borderRadius: 8, background: "#26262e", color: "#c9c9d4", fontSize: 12, textAlign: "center", padding: 10 }}
                        >
                          gif posted, not worth server space
                        </div>
                      );
                    }
                    const url = signed[a.storage_path];
                    if (!url) return null;
                    return isImage(a.content_type) ? (
                      <a key={a.storage_path} href={url} target="_blank" rel="noreferrer">
                        <img src={url} alt={a.filename} style={{ width: "100%", height: 130, objectFit: "cover", borderRadius: 10, display: "block" }} />
                      </a>
                    ) : (
                      <a key={a.storage_path} href={url} target="_blank" rel="noreferrer"
                        style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 130, borderRadius: 10, background: "#26262e", color: "#c9c9d4", fontSize: 12, textAlign: "center", padding: 8, wordBreak: "break-all" }}>
                        📎 {a.filename}
                      </a>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginTop: 32 }}>
          <button
            onClick={() => go(tab, page - 1)}
            disabled={page <= 1}
            style={{ padding: "8px 20px", borderRadius: 8, border: "1px solid #26262e", background: "transparent", color: page <= 1 ? "#444" : "#e8e8ec", cursor: page <= 1 ? "default" : "pointer", fontSize: 13 }}
          >
            ← Prev
          </button>
          <span style={{ color: "#9a9aa6", fontSize: 13 }}>Page {page} of {totalPages}</span>
          <button
            onClick={() => go(tab, page + 1)}
            disabled={page >= totalPages}
            style={{ padding: "8px 20px", borderRadius: 8, border: "1px solid #26262e", background: "transparent", color: page >= totalPages ? "#444" : "#e8e8ec", cursor: page >= totalPages ? "default" : "pointer", fontSize: 13 }}
          >
            Next →
          </button>
        </div>
      )}
    </main>
  );
}
