// Beyond the Map · One local journal per MatGame account, plus a separate offline slot.
(function () {
  "use strict";

  const endpoint = "/beyondthemap/api/save";
  const prefix = "beyondthemap:journal:v1:";
  let slot, token, entry, timer, loading;
  let writing = false, localOK = true, conflict = false;

  function valid(state) {
    return state?.v === 1 && typeof state.won === "boolean" &&
      Array.isArray(state.rings) && state.rings.length === 3 &&
      state.rings.every(r => typeof r === "boolean");
  }

  // Snapshots are strings so the game can mutate its live state during an upload.
  function readLocal() {
    try {
      const saved = JSON.parse(localStorage.getItem(slot));
      if (saved && valid(JSON.parse(saved.snapshot))) return saved;
    } catch { /* Missing access or an unreadable save must not prevent startup. */ }
    return { snapshot: null, revision: 0, pending: false };
  }

  function persist() {
    try {
      localStorage.setItem(slot, JSON.stringify(entry));
      localOK = true;
    } catch { localOK = false; }
  }

  function backup() {
    conflict = true;
    try {
      localStorage.setItem(slot + ":conflict", JSON.stringify(entry));
      return true;
    } catch { return false; }
  }

  async function get(url) {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(3500) });
    if (!response.ok) throw new Error("MatGame ist nicht erreichbar.");
    return response.json();
  }

  async function open() {
    let session;
    if (/^https?:$/.test(location.protocol) && location.pathname.startsWith("/beyondthemap/")) {
      try { session = await get("/api/matgame/session"); } catch { /* Play locally. */ }
    }
    const id = session?.signedIn && session.account?.id;
    slot = prefix + (id || "offline");
    entry = readLocal();
    if (id && session.antiforgery) {
      try {
        const remote = await get(endpoint);
        if (remote.accountId === id && Number.isSafeInteger(remote.revision) &&
            (remote.state === null ? remote.revision === 0 : valid(remote.state))) {
          token = session.antiforgery;
          reconcile(remote);
        }
      } catch { /* Keep this account's pending edits for the next launch. */ }
    }
    return JSON.parse(entry.snapshot);
  }

  function reconcile(remote) {
    const snapshot = remote.state && JSON.stringify(remote.state);
    if (entry.pending && snapshot !== entry.snapshot) {
      // The tab may have closed while its previous PUT was waiting for a reply.
      if (snapshot && snapshot === entry.sent && remote.revision === entry.revision + 1)
        entry.revision = remote.revision;

      if (entry.revision === remote.revision) {
        flush();
        return;
      }
      if (!backup()) {
        token = null;
        return;
      }
    }
    entry = { snapshot, revision: remote.revision, pending: false };
    persist();
  }

  function save(state) {
    if (!entry || !valid(state)) return;
    const snapshot = JSON.stringify(state);
    if (snapshot === entry.snapshot) return;
    entry.snapshot = snapshot;
    entry.pending = slot !== prefix + "offline";
    persist();
    if (token && !writing && !timer) timer = setTimeout(flush, 400);
  }

  async function flush() {
    clearTimeout(timer);
    timer = null;
    if (!token || writing || !entry?.pending) return;
    writing = true;
    entry.sent = entry.snapshot;
    persist();
    const state = JSON.parse(entry.sent);
    const body = JSON.stringify({
      state, rings: state.rings.filter(Boolean).length, won: state.won, revision: entry.revision
    });
    try {
      const response = await fetch(endpoint, {
        method: "PUT", headers: { "Content-Type": "application/json", RequestVerificationToken: token },
        body, keepalive: new TextEncoder().encode(body).length <= 65536,
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        if (response.status === 409) backup();
        token = null;
        return;
      }
      const { revision } = await response.json();
      if (revision !== entry.revision + 1) throw new Error("Unerwarteter Spielstand.");
      entry.revision = revision;
      entry.pending = entry.sent !== entry.snapshot;
      delete entry.sent;
      persist();
    } catch {
      token = null;
    } finally {
      writing = false;
      if (token && entry.pending) flush();
    }
  }

  function status() {
    if (!entry) return "Lade Spielstand …";
    if (!localOK && (!token || entry.pending)) return "Speichern fehlgeschlagen";
    if (conflict) return "Spielstände weichen ab · lokal gesichert";
    if (!entry.snapshot) return "Noch kein Spielstand";
    if (token) return entry.pending ? "Speichere in MatGame …" : "In MatGame gespeichert";
    return "Auf diesem Gerät gespeichert";
  }

  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
  window.Journal = Object.freeze({ load: () => loading ??= open(), save, status });
})();
