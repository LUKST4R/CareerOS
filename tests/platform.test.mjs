import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import ts from "typescript"
import fs from "node:fs"
import { plan, agenda, calendar, gradeStats, makeCards } from "../src/study.ts"
import { makePDF } from "../src/resume.ts"
import { readText } from "../src/analysis.ts"
import { initial } from "../src/core.ts"
import * as identity from "../app/api/identity.ts"
import boards from "../src/boards.json" with { type: "json" }
const db = new DatabaseSync(":memory:")
for (const file of ["0000_workspace", "0001_club"])
  db.exec(fs.readFileSync("drizzle/" + file + ".sql", "utf-8"))
const env = {
  DB: {
    prepare(q) {
      const stmt = db.prepare(q)
      return {
        bind(...args) {
          return {
            first: async (k) => {
              const row = stmt.get(...args)
              return k ? row?.[k] : row
            },
            run: async () => ({ meta: stmt.run(...args) }),
            all: () => ({ results: stmt.all(...args) }),
          }
        },
      }
    },
    async batch(statements) {
      return statements.map((s) => s.all())
    },
  },
}
const imports = {
  "cloudflare:workers": { env },
  "../identity": identity,
  "../../chatgpt-auth": { chatGPTSignInPath: () => "/login", chatGPTSignOutPath: () => "/logout" },
}
function route(key) {
  const js = ts.transpileModule(fs.readFileSync("app/api/" + key + "/route.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  new Function("require", "exports", js)((name) => imports[name], exports)
  return exports
}
const state = route("state")
async function request(who, fn, data, tag = who) {
  const headers = { "content-type": "application/json" }
  if (who) headers["oai-authenticated-user-id"] = who
  if (tag) headers["x-careeros-user"] = await identity.digest(tag)
  return fn(
    new Request("https://example.test/", {
      method: data ? (fn === state.PUT ? "PUT" : "POST") : "GET",
      headers,
      body: JSON.stringify(data),
    }),
  )
}
test("independent profiles, guest access, stale revisions and private data", async () => {
  const data = initial()
  data.personal.cv = "unique private text"
  const write = { version: 0, data }
  assert.equal((await request("", state.PUT, write)).status, 403)
  assert.equal((await request("first", state.PUT, write)).status, 200)
  assert.equal((await request("first", state.PUT, write)).status, 409)
  assert.equal((await request("second", state.PUT, write, "first")).status, 403)
  assert.equal((await (await request("first", state.GET)).json()).data.personal.cv, data.personal.cv)
  assert.equal((await (await request("second", state.GET)).json()).data, null)
  assert.equal((await (await request("", state.GET)).json()).guest, true)
})
test("exam planning, deadlines, grade targets, flash cards, iCalendar", () => {
  const courses = [
    {
      name: "Algoritmi",
      credits: 5,
      date: "2027-01-03",
      tasks: [{ name: "x", date: "2027-01-01", done: true }],
    },
    { name: "Algebră", date: "2027-02-01", credits: 5 },
  ]
  const events = agenda(courses, "2026-12-31", "Examen")
  assert.equal(events.length, 2)
  assert.equal(events[0].left, 3)
  const times = plan(courses, "2026-12-31", 6)
  assert.equal(times[0] + times[1], 360)
  assert.ok(times[0] > times[1])
  assert.match(calendar(events), /DTSTART;VALUE=DATE:20270103\r\nSUMMARY:Algoritmi/)
  assert.equal(gradeStats([{ grade: 8, weight: 40 }], 8).needed, 8)
  assert.equal(
    gradeStats(
      [
        { grade: 10, weight: 30 },
        { grade: 8, weight: 70 },
      ],
      9,
    ).average,
    8.6,
  )
  assert.equal(
    makeCards("Un pointer este o variabilă care reține o adresă.", true)[0].a,
    "o variabilă care reține o adresă.",
  )
})
test("Romanian CV text on multiple pages remains selectable", async () => {
  const doc = await makePDF(
    {
      name: "Șerban Țăran",
      title: "Inginer",
      contact: "contact@example.com",
      sections: [{ name: "Educație", text: "Matematică și Calculatoare\n".repeat(130) }],
      color: "#204773",
      center: true,
    },
    async (name) => fs.readFileSync("public/fonts/" + name),
  )
  assert.ok(doc.getNumberOfPages() > 1)
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs")
  const text = await readText(new File([doc.output("arraybuffer")], "cv.pdf"), pdf)
  assert.ok(text.includes("Șerban Țăran"))
  assert.ok(text.includes("Matematică și Calculatoare"))
})
test("all fallback feeds include dated employer links", () => {
  assert.equal(Object.keys(boards).length, 12)
  for (const country in boards) {
    const data = JSON.parse(fs.readFileSync("public/markets/" + country + ".json", "utf8"))
    assert.ok(data.at && data.jobs.length)
    for (const j of data.jobs) {
      assert.equal(j.market, country)
      assert.ok(boards[country].includes(j.board))
      assert.ok(j.link.startsWith("https://jobs.smartrecruiters.com/"))
    }
  }
})
