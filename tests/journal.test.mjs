import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../src/BeyondTheMap.Module/wwwroot/storage.js", import.meta.url), "utf8");
const start = { v: 1, rings: [false, false, false], won: false, location: "Mühle" };
const cave = { ...start, rings: [true, false, false], location: "Grotte" };

function harness() {
  const slots = new Map(), uploads = [];
  let account = null, remote = null, put;
  const page = (protocol = "https:") => {
    let hide;
    const window = { addEventListener(name, fn) { if (name === "pagehide") hide = fn; } };
    const fetch = async (url, options) => {
      if (protocol !== "https:") assert.fail("Kein Netzwerk für lokale Dateien.");
      if (url === "/api/matgame/session")
        return Response.json({ signedIn: !!account, account: { id: account }, antiforgery: "csrf" });
      assert.equal(url, "/beyondthemap/api/save");
      if (options.method !== "PUT")
        return Response.json({ accountId: account, revision: 0, state: null, ...remote });
      assert.equal(options.headers.RequestVerificationToken, "csrf");
      const body = JSON.parse(options.body);
      uploads.push(body);
      if (put) return put(body);
      remote = { state: body.state, revision: body.revision + 1 };
      return Response.json({ revision: remote.revision });
    };
    runInNewContext(source, {
      window, document: { addEventListener() {} }, location: { protocol, pathname: "/beyondthemap/" },
      fetch, AbortSignal, TextEncoder, setTimeout, clearTimeout, JSON,
      localStorage: { getItem: key => slots.get(key) ?? null, setItem: (key, value) => slots.set(key, value) }
    });
    return { ...window.Journal, hide };
  };
  return {
    page, slots, uploads,
    set account(value) { account = value; remote = null; },
    set remote(value) { remote = value; },
    set put(value) { put = value; }
  };
}

test("Local files and anonymous users never send progress to a MatGame account", async () => {
  const h = harness();
  const file = h.page("file:");
  assert.equal(await file.load(), null);
  file.save(start);
  assert.equal(await h.page("file:").load().then(s => s.location), "Mühle");
  const visitor = h.page();
  await visitor.load();
  visitor.save(cave);
  h.account = 9;
  const player = h.page();
  assert.equal(await player.load(), null);
  assert.equal(h.uploads.length, 0);
  player.save(start);
  await player.hide();
  assert.deepEqual(h.uploads[0], { state: start, revision: 0, won: false, rings: 0 });
  h.account = 42;
  assert.equal(await h.page().load(), null);
  h.account = null;
  assert.deepEqual(await h.page().load(), cave);
});

test("Rapid changes persist locally right away, then upload one revision at a time", async () => {
  const h = harness();
  h.account = 3;
  const player = h.page();
  await player.load();
  const gate = Promise.withResolvers();
  h.put = () => gate.promise;
  player.save(start);
  const first = player.hide();
  player.save(cave);
  await player.hide();
  assert.equal(h.uploads.length, 1);
  assert.deepEqual(JSON.parse(JSON.parse([...h.slots.values()][0]).snapshot), cave);
  h.put = null;
  gate.resolve(Response.json({ revision: 1 }));
  await first;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.uploads.length, 2);
  assert.deepEqual(h.uploads[1], { state: cave, revision: 1, rings: 1, won: false });
  assert.match(player.status(), /MatGame gespeichert/);
});

test("A failed PUT survives reload and retries when the server has not changed", async () => {
  const h = harness();
  h.account = 8;
  h.remote = { state: start, revision: 4 };
  const player = h.page();
  assert.deepEqual(await player.load(), start);
  h.put = () => { throw new Error("offline"); };
  player.save(cave);
  await player.hide();
  assert.match(player.status(), /Gerät gespeichert/);
  h.put = null;
  assert.deepEqual(await h.page().load(), cave);
  assert.equal(h.uploads.length, 2);
  assert.deepEqual(h.uploads[1], { state: cave, revision: 4, rings: 1, won: false });
});

test("Concurrent progress is kept in a local backup without overwriting the server", async () => {
  const h = harness();
  h.account = 8;
  const player = h.page();
  await player.load();
  h.put = () => new Response(null, { status: 409 });
  player.save(cave);
  await player.hide();
  assert.match(player.status(), /weichen ab/);
  h.remote = { revision: 1, state: start };
  assert.deepEqual(await h.page().load(), start);
  assert.equal(h.uploads.length, 1);
  const key = [...h.slots.keys()].find(k => k.endsWith(":conflict"));
  assert.deepEqual(JSON.parse(JSON.parse(h.slots.get(key)).snapshot), cave);
});
