import ignore from "ignore"
import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import os from "node:os"
import path from "node:path"
import { snapshot } from "../scripts/snapshot.mjs"
import ts from "typescript"
import fs from "node:fs"
import * as policy from "../src/gitpolicy.ts"
import * as identity from "../app/api/identity.ts"
import { generateReadme, explain } from "../src/explain.ts"
import * as fflate from "fflate"
function load(file, imports, fetch) {
  const js = ts.transpileModule(fs.readFileSync(file, "utf-8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  new Function("require", "exports", "fetch", js)((key) => imports[key], exports, fetch)
  return exports
}
const { pack, zipFiles, mdPart, publish } = load("src/bundle.ts", {
  ignore: { default: ignore },
  fflate,
  "./gitpolicy": policy,
  "./direct": {},
})
const enc = (s) => new TextEncoder().encode(s)
const example = {
  "Note/src/main.c": enc(
    '#include <stdio.h>\nint calc(int x){return x*2;}\nint main(){ int n; scanf("%d",&n); printf("%d",calc(n)); return 0; }',
  ),
  "Note/img/icon.png": new Uint8Array([0, 2, 254, 10]),
  "Note/README.md": enc("A small project for my class."),
  "Note/.env": enc("example"),
  "Note/.git/config": enc("private"),
  "Note/.github/workflows/test.yml": enc("test"),
  "Note/node_modules/test.js": enc("nothing"),
  "Note/test.txt": enc("password=" + '"only-a-dummy-value"'),
}
const zip = (src) => new File([fflate.zipSync(src)], "test.zip")
test("ZIP preserves structure, assets and existing README while omitting sensitive/local files", async () => {
  const b = await pack([zip(example)])
  assert.equal(b.name, "Note")
  assert.equal(b.skipped.length, 5)
  assert.deepEqual(
    b.parts.map((p) => p.path),
    ["src/main.c", "img/icon.png", "README.original.md"],
  )
  const exp = fflate.unzipSync(zipFiles([...b.parts, mdPart("new")]))
  assert.deepEqual(exp["img/icon.png"], example["Note/img/icon.png"])
  assert.deepEqual(exp["README.original.md"], example["Note/README.md"])
  assert.deepEqual(exp["README.md"], enc("new"))
})
test("Reject collisions, oversized files and unsafe paths", async () => {
  assert.equal(policy.pathsValid(["../out"]), false)
  assert.equal(policy.pathsValid(["test", "test/x"]), false)
  assert.equal(policy.pathsValid(["secret.pem"]), false)
  assert.equal(policy.pathsValid([".env.example"]), true)
  assert.equal(policy.pathsValid(["src/a.c", "src/A.c"]), false)
  await assert.rejects(pack([zip({ "../oops": enc("x") })]), /path/)
  await assert.rejects(pack([new File([new Uint8Array(policy.maxFile + 1)], "big")]), /size/)
})
test("README suggestions reflect actual C and Node sources", () => {
  const c = generateReadme(
    "Note",
    ["src/main.c"],
    [{ path: "src/main.c", body: new TextDecoder().decode(example["Note/src/main.c"]) }],
    true,
    "Un mic program",
  )
  assert.match(c, /gcc src\/main\.c -o app/)
  assert.match(c, /calc/)
  assert.match(c, /citește date de la tastatură/)
  const js = generateReadme(
    "App",
    ["package.json", "src/index.ts"],
    [
      {
        path: "package.json",
        body: JSON.stringify({ scripts: { dev: "vite", test: "vitest" }, dependencies: { react: "18" } }),
      },
    ],
    false,
  )
  assert.match(js, /npm run dev/)
  assert.match(js, /npm run test/)
  assert.match(js, /react/)
  assert.doesNotMatch(js, /gcc/)
  const info = explain(
    "App",
    ["src/main.c", "tests/test.c"],
    [],
    true,
    "",
    "# App\n\nAcesta este un exemplu de proiect pentru teste.\n## Features\n- Afișează rezultate",
  )
  assert.match(info.about, /Acesta/)
  assert.equal(info.features[0], "Afișează rezultate")
  assert.equal(info.groups[1].name, "Teste")
})
test("Nested gitignore rules filter ZIP contents and preserve negated matches", async () => {
  const b = await pack([
    zip({
      "P/.gitignore": enc("*.log\n/cache/\n!ok.log"),
      "P/ok.log": enc("log"),
      "P/src/errors.log": enc("log"),
      "P/cache/1.c": enc("test"),
      "P/src/.gitignore": enc("tmp*.txt"),
      "P/src/tmp1.txt": enc("tmp"),
      "P/src/main.c": enc("main"),
    }),
  ])
  assert.deepEqual(
    b.parts.map((p) => p.path),
    [".gitignore", "ok.log", "src/.gitignore", "src/main.c"],
  )
  assert.equal(b.skipped.filter((p) => p.reason === "ignored").length, 3)
})

test("A repository without a README can be explained from its entry file, without reading ignored directories", async () => {
  const entries = ["node_modules/demo/index.js", "src/main.c", "tests/test.c", "app.min.js"].map(
    (path, i) => ({ type: "blob", size: 500, path, sha: String(i).repeat(40) }),
  )
  const snippets = await policy.examplesFromTree(entries, async (sha) => {
    assert.equal(sha, "1".repeat(40))
    return { content: btoa('int main(){ int a; scanf("%d", &a); }') }
  })
  assert.equal(snippets.length, 1)
  const info = explain(
    "Note",
    entries.map((x) => x.path),
    snippets,
    true,
  )
  assert.match(info.detail, /citește date de la tastatură/)
  assert.equal(info.primary, "src/main.c")
})

const { gitZip } = load("src/gitarchive.ts", { fflate, "./gitpolicy": policy })
function client() {
  const calls = []
  let created = 0,
    stale = true
  const requester = async (url, p) => {
    const u = new URL(url)
    calls.push({ url, method: p.method, redirect: p.redirect, credentials: p.credentials })
    assert.equal(u.origin, "https://api.github.com")
    const data = p.body ? JSON.parse(p.body) : {}
    if (p.headers.Authorization.endsWith("invalid")) return Response.json({}, { status: 401 })
    const owner = { login: "sample", id: 62 }
    const repo = { id: 78, owner, name: "Note", private: true, default_branch: "main" }
    if (u.pathname === "/user") return Response.json(owner)
    if (u.pathname === "/user/repos" && p.method === "POST") {
      assert.equal(data.auto_init, true)
      assert.equal(data.private, true)
      if (created++) return Response.json({}, { status: 422 })
      return Response.json(repo, { status: 201 })
    }
    if (u.pathname === "/repos/sample/Note") return Response.json(repo)
    if (u.pathname.endsWith("/ref/heads/main"))
      return Response.json({
        object: {
          sha:
            stale && calls.filter((x) => x.url.endsWith("/ref/heads/main")).length > 1 ? "foreign" : "first",
        },
      })
    if (u.pathname.endsWith("/git/commits/first")) return Response.json({ sha: "first", parents: [] })
    if (u.pathname.endsWith("/git/blobs")) {
      assert.equal(data.content, "AAL+Cg==")
      return Response.json({ sha: "blob" })
    }
    if (u.pathname.endsWith("/git/trees")) {
      assert.equal(data.tree.find((f) => f.path === "img/icon.png").sha, "blob")
      assert.equal(data.tree.find((f) => f.path === "README.md").content, "# Note")
      return Response.json({ sha: "tree" })
    }
    if (u.pathname.endsWith("/git/commits")) {
      assert.deepEqual(data.parents, ["first"])
      return Response.json({ sha: "done" })
    }
    if (u.pathname.endsWith("/refs/heads/main") && p.method === "PATCH") {
      assert.equal(data.force, false)
      return Response.json({ object: { sha: "done" } })
    }
    throw Error("Unexpected request")
  }
  return {
    ...load("src/direct.ts", { "./gitpolicy": policy }, requester),
    calls,
    release: () => {
      stale = false
    },
  }
}
const temporary = () => "github_" + "pat_" + "j".repeat(48)
test("GitHub authorization is temporary, never sent to the site, and disconnect stops a write", async () => {
  const api = client()
  await assert.rejects(api.connect("not a token"), /format/)
  assert.equal(api.calls.length, 0)
  await assert.rejects(api.connect(temporary() + "invalid"), /reconnect/)
  assert.equal(await api.connect(temporary()), "sample")
  await assert.rejects(api.callGit("start", { login: "other" }), /reconnect/)
  api.disconnect()
  await assert.rejects(api.callGit("start", { login: "sample" }), /reconnect/)
  assert.equal(api.currentAccount(), undefined)
  assert.ok(
    api.calls.every(
      (x) => x.url === "https://api.github.com/user" && x.credentials === "omit" && x.redirect === "error",
    ),
  )
})
test("Create a private repo, detect branch changes, resume and reject duplicate names", async () => {
  const api = client()
  await api.connect(temporary())
  const b = await pack([zip(example)])
  const stage = { hashes: new Map() }
  const post = (state = stage) =>
    publish(
      [...b.parts, mdPart("# Note")],
      { login: "sample", repo: "Note", private: true, desc: "example" },
      state,
      () => {},
      api.callGit,
    )
  await assert.rejects(post(), /conflict/)
  assert.equal(api.calls.filter((c) => c.method === "PATCH").length, 0)
  api.release()
  const result = await post()
  assert.equal(result.count, 4)
  assert.equal(result.sha, "done")
  assert.equal(api.calls.filter((c) => c.url.endsWith("/user/repos")).length, 1)
  assert.equal(api.calls.filter((c) => c.url.endsWith("/blobs")).length, 1)
  await assert.rejects(post({ hashes: new Map() }), /name/)
  assert.equal(api.calls.filter((c) => c.method === "PATCH").length, 1)
})
test("Git ZIP extracts into a clean main branch with an index and fresh history", async () => {
  const b = await pack([zip({ ...example, "Note/școală/data.txt": enc("ok"), "Note/src.c": enc("ok") })])
  const archive = await gitZip(b.name, [...b.parts, mdPart("# Note")])
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "careeros-git-"))
  try {
    for (const [key, value] of Object.entries(fflate.unzipSync(archive))) {
      const out = path.join(dir, key)
      fs.mkdirSync(path.dirname(out), { recursive: true })
      fs.writeFileSync(out, value)
    }
    const git = (...args) =>
      execFileSync("git", args, { cwd: path.join(dir, b.name), encoding: "utf8" }).trim()
    assert.equal(git("branch", "--show-current"), "main")
    assert.equal(git("rev-list", "--count", "HEAD"), "1")
    assert.equal(git("remote"), "")
    assert.equal(git("status", "--porcelain"), "")
    assert.equal(git("show", "HEAD:README.md"), "# Note")
    git("fsck", "--strict")
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test("CareerOS portable export includes all selected sources and excludes hosted data", async () => {
  const data = snapshot()
  const b = await pack([new File([data], "CareerOS.zip")])
  assert.deepEqual(b.skipped, [])
  assert.equal(b.name, "CareerOS")
  assert.equal(b.parts.length, Object.keys(fflate.unzipSync(data)).length)
  assert.ok(b.parts.find((p) => p.path === "src/portfolio.tsx"))
  assert.ok(b.parts.find((p) => p.path === b.old).content.startsWith("# CareerOS"))
  assert.ok(
    !b.parts.some(
      (p) => p.path.startsWith(".openai/") || p.path.startsWith(".wrangler/") || p.path.startsWith(".git/"),
    ),
  )
  assert.ok(!b.parts.some((p) => p.content?.match(/appgprj_[a-z0-9]{20,}/)))
  assert.match(b.parts.find((p) => p.path === "app/api/identity.ts").content, /return false/)
})
test("Source download requires an authenticated owner", async () => {
  const route = load("app/api/source/route.ts", {
    "../identity": { ...identity, admin: async (r) => identity.uid(r) === "owner" },
    "virtual:careeros-source": { default: btoa("example") },
  })
  const send = async (user) =>
    route.POST(
      new Request("https://example.test/api/source", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "oai-authenticated-user-id": user,
          "x-careeros-user": await identity.digest(user),
        },
      }),
    )
  assert.equal((await send("")).status, 403)
  assert.equal((await send("someone")).status, 403)
  const r = await send("owner")
  assert.equal(await r.text(), "example")
  assert.equal(r.headers.get("cache-control"), "private, no-store")
})

const sampleTarget = { login: "student", repo: "SudokuGameProject", desc: "Proiect 4×4", private: false }
const sampleOwner = { id: 101, login: sampleTarget.login, type: "User" }
const sampleRepo = {
  owner: sampleOwner,
  id: 811,
  name: sampleTarget.repo,
  private: false,
  permissions: { push: true },
  default_branch: "main",
}
function mockRepo(route) {
  const calls = []
  const api = load("src/direct.ts", { "./gitpolicy": policy }, async (url, opts) => {
    const u = new URL(url)
    assert.equal(u.origin, "https://api.github.com")
    const path = u.pathname + u.search
    const data = opts.body ? JSON.parse(opts.body) : undefined
    calls.push({ path, method: opts.method, data })
    if (path === "/user") return Response.json(sampleOwner)
    const result = route(path, opts.method, data)
    if (result !== undefined) return result
    if (path === "/repos/student/SudokuGameProject") return Response.json(sampleRepo)
    if (path.endsWith("/branches?per_page=1")) return Response.json([])
    if (path.endsWith("/contents/README.md"))
      return Response.json({ commit: { sha: "base", parents: [] } }, { status: 201 })
    if (path.endsWith("/git/ref/heads/main")) return Response.json({ object: { sha: "base" } })
    if (path.endsWith("/git/trees")) return Response.json({ sha: "tree" })
    if (path.endsWith("/git/commits")) return Response.json({ sha: "next" })
    if (path.endsWith("/git/refs/heads/main")) return Response.json({ object: { sha: "next" } })
    return Response.json({}, { status: 500 })
  })
  return { ...api, calls }
}
test("Verified identity does not imply creation rights. Distinguish 403, policy, verification and throttling", async () => {
  for (const [message, code] of [
    ["Resource not accessible by personal access token", "createDenied"],
    ["You have exceeded a secondary rate limit", "rate"],
    ["Please verify your email address", "verifyEmail"],
    ["Account has been flagged", "restriction"],
  ]) {
    const api = mockRepo(() => Response.json({ message }, { status: 403 }))
    await api.connect(temporary())
    const stage = { hashes: new Map() }
    await assert.rejects(
      publish([mdPart("# Sudoku")], sampleTarget, stage, () => {}, api.callGit),
      { message: code },
    )
    assert.equal(api.currentAccount(), sampleTarget.login)
    assert.equal(stage.id, undefined)
    assert.deepEqual(
      api.calls.filter((c) => c.method !== "GET").map((c) => c.path),
      ["/user/repos"],
    )
  }
})
test("Upload 10 files to an explicitly selected empty public repository using Contents only", async () => {
  const api = mockRepo(() => undefined)
  await api.connect(temporary())
  const b = await pack([
    zip(
      Object.fromEntries(
        Array.from({ length: 9 }, (_, i) => ["SudokuGameProject/f" + i + ".vhd", enc("-- fișier " + i)]),
      ),
    ),
  ])
  const md = "# SudokuGameProject\n\nGrilă 4×4"
  const result = await publish(
    [...b.parts, mdPart(md)],
    { ...sampleTarget, existing: true },
    { hashes: new Map() },
    () => {},
    api.callGit,
  )
  assert.equal(result.count, 10)
  assert.equal(
    api.calls.some((c) => c.path === "/user/repos"),
    false,
  )
  const writes = api.calls.filter((c) => c.method !== "GET")
  assert.equal(writes[0].method, "PUT")
  assert.equal(writes[0].path, "/repos/student/SudokuGameProject/contents/README.md")
  assert.equal(Buffer.from(writes[0].data.content, "base64").toString("utf8"), md)
  assert.equal("sha" in writes[0].data, false)
  assert.equal(writes[1].data.tree.length, 10)
  assert.deepEqual(writes[2].data.parents, ["base"])
  assert.deepEqual(writes[3].data, { sha: "next", force: false })
})
test("Stop before writing on nonempty, inaccessible, mismatched visibility, archived or foreign repositories", async () => {
  for (const [changes, code] of [
    [{ private: true }, "wrongTarget"],
    [{ owner: { ...sampleOwner, id: 204 } }, "wrongTarget"],
    [{ archived: true }, "wrongTarget"],
    [{ permissions: { push: false } }, "wrongTarget"],
    [{ branches: [{ name: "dev" }] }, "notEmpty"],
    [{ missing: true }, "noAccess"],
  ]) {
    const api = mockRepo((path) => {
      if (changes.missing) return Response.json({}, { status: 404 })
      if (path.endsWith("/branches?per_page=1")) return Response.json(changes.branches || [])
      return Response.json({ ...sampleRepo, ...changes })
    })
    await api.connect(temporary())
    await assert.rejects(api.callGit("start", { ...sampleTarget, existing: true, readme: "Iw==" }), {
      message: code,
    })
    assert.ok(api.calls.every((x) => x.method === "GET"))
  }
})
test("A Contents 403 after creation can be retried with a corrected token without a duplicate repository", async () => {
  let limited = true
  const api = mockRepo((path) => {
    if (path === "/user/repos") return Response.json(sampleRepo, { status: 201 })
    if (path.endsWith("/git/commits/base")) return Response.json({ sha: "base", parents: [] })
    if (path.endsWith("/git/trees") && limited)
      return Response.json({ message: "Resource not accessible by personal access token" }, { status: 403 })
  })
  const stage = { hashes: new Map() }
  const go = () => publish([mdPart("# Sudoku")], sampleTarget, stage, () => {}, api.callGit)
  await api.connect(temporary())
  await assert.rejects(go(), { message: "contentsDenied" })
  assert.ok(stage.id)
  api.disconnect()
  await assert.rejects(go(), { message: "reconnect" })
  limited = false
  await api.connect(temporary() + "updated")
  assert.equal((await go()).sha, "next")
  assert.equal(api.calls.filter((c) => c.path === "/user/repos").length, 1)
})
