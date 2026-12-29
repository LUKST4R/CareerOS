import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { decimal, result, totals, groups, partsResult, emptyBook } from "../src/grades.ts"
const catalog = JSON.parse(readFileSync("src/catalog.json", "utf8"))
const calc2 = catalog[0].years[1].rows
const data = groups(calc2, {})
const mark = (grade, weight, min = "") => ({
  name: "Test",
  grade: String(grade),
  weight: String(weight),
  min,
})
test("All 48 curricula resolve to 30 ECTS per semester and a perfect annual score of 10", () => {
  for (const program of catalog)
    for (const year of program.years) {
      const book = { records: {}, options: {} }
      for (const g of groups(year.rows, {})) {
        assert.equal(new Set(g.choices.map((x) => x.credits)).size, 1)
        book.options[g.key] = g.choices.at(-1).id
        book.records[book.options[g.key]] = { final: "10" }
      }
      const rows = groups(year.rows, book.options)
      assert.ok(rows.every((x) => x.subject && x.subject.kind !== "FA" && x.subject.domain !== "defense"))
      for (const sem of [1, 2])
        assert.equal(
          totals(
            rows.filter((g) => g.semester === sem),
            book,
          ).planned,
          30,
          program.id,
        )
      const sum = totals(rows, book)
      assert.equal(sum.planned, 60)
      assert.equal(sum.annual, 10)
      assert.equal(sum.earned, 60)
      assert.equal(sum.complete, true)
    }
})
test("Empty data, failed course, pass/fail, and provisional weighted average", () => {
  assert.equal(totals(data, emptyBook).annual, null)
  assert.equal(totals(data, emptyBook).average, null)
  const records = { "CALC-2-15": { final: "10" }, "CALC-2-16": { final: "8" }, "CALC-2-17": { final: "4" } }
  const book = { records, options: {} }
  const sum = totals(data, book)
  assert.equal(sum.points, 88)
  assert.equal(sum.average, 8.8)
  assert.equal(sum.earned, 10)
  assert.equal(sum.annual, 88 / 60)
  assert.equal(sum.failed, 1)
  assert.equal(sum.complete, false)
  records["CALC-2-29"] = { final: "A" }
  assert.equal(totals(data, book).earned, 12)
  assert.equal(totals(data, book).points, 108)
  records["CALC-2-29"] = { final: "R" }
  assert.equal(totals(data, book).failed, 2)
  assert.equal(totals(data, book).earned, 10)
})
test("Only the chosen elective counts. A different year or an extra course never changes results", () => {
  const book = {
    records: {
      "CALC-2-21.1": { final: "8" },
      "CALC-2-21.2": { final: "6" },
      "CALC-2-103": { final: "10" },
      "CALC-1-1": { final: "10" },
    },
    options: {},
  }
  assert.equal(totals(data, book).points, 0)
  book.options["CALC-2-21"] = "CALC-2-21.2"
  const selected = groups(calc2, book.options)
  assert.equal(totals(selected, book).points, 12)
  assert.equal(totals(selected, book).earned, 2)
})
test("Incomplete assessments are partial. Estimates respect decimal weights and grade thresholds", () => {
  const parts = [mark("8,5", 50, "5"), mark(9, 30), mark(6, 20)]
  assert.equal(partsResult(parts).average, 8.15)
  assert.equal(result({ parts }).estimated, true)
  assert.equal(result({ parts, final: "7" }).value, 7)
  assert.equal(result({ parts, final: "7" }).estimated, false)
  const low = [mark(4, 50, "5"), mark(10, 50)]
  assert.equal(result({ parts: low }).passed, false)
  assert.equal(totals(data, { records: { "CALC-2-16": { parts: low } }, options: {} }).earned, 0)
  assert.equal(result({ parts: [mark(5, 100)] }).passed, true)
  assert.equal(partsResult([mark(8, 50), mark("", 50)]).partial, 8)
  assert.equal(partsResult([mark(8, 50), mark("", 50)]).average, null)
  assert.equal(partsResult([mark(8, 80), mark(6, 30)]).average, null)
  assert.equal(partsResult([mark(2, 33.33), mark(5, 33.33), mark(8, 33.34)]).average, 5.0003)
  for (const x of ["", "-2", "10.01", "a", "1e1", "NaN", "0,100"]) assert.equal(decimal(x, 0, 10), null)
  for (const x of ["0", "-4", "101", ""]) assert.equal(partsResult([mark("7", x)]).valid, false)
})
test("The final annual score includes both semesters and uses zero credits for failures", () => {
  const options = Object.fromEntries(data.map((g) => [g.key, g.choices[0].id]))
  const list = groups(calc2, options)
  const records = Object.fromEntries(
    list.map((g) => [g.subject.id, { final: g.semester === 1 ? "10" : "8" }]),
  )
  assert.equal(totals(list, { options, records }).annual, 9)
  records["CALC-2-16"] = { final: "3" }
  const sum = totals(list, { options, records })
  assert.equal(sum.annual, 8)
  assert.equal(sum.complete, true)
  assert.equal(sum.earned, 54)
  records["CALC-2-16"] = { parts: [mark(9, 100)] }
  assert.equal(totals(list, { options, records }).complete, false)
})
test("No legacy pages or XP rewards in the running UI", () => {
  for (const file of [
    "app/page.tsx",
    "src/welcome.tsx",
    "src/catalogue.tsx",
    "src/projects.tsx",
    "src/exam.tsx",
  ]) {
    const code = readFileSync(file, "utf8")
    assert.doesNotMatch(
      code,
      /\bXP\b|\bDashboard\b|\bTimetable\b|\bUniversity\b|go\("(university|orar|progress)"|\.xp\b/,
    )
  }
})
