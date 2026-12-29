import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createSet, plans, selectTopics, titleFor } from "../src/acexam.ts"
import { extra, generateExtra } from "../src/extra.ts"
import { subjects, problem } from "../src/visual.ts"
const catalog = JSON.parse(readFileSync(new URL("../src/catalog.json", import.meta.url), "utf8"))
const years = catalog.flatMap((p) => p.years)
const rows = years.flatMap((y) => y.rows)
const topics = new Set(Object.values(plans).flat())
test("UTCN curricula, links, course identifiers and topics", () => {
  assert.equal(catalog.length, 18)
  assert.equal(years.length, 48)
  assert.equal(rows.length, 1094)
  assert.equal(new Set(rows.map((x) => x.id)).size, rows.length)
  const sheets = new Set(rows.filter((x) => x.sheet).map((x) => x.sheet))
  assert.equal(sheets.size, 159)
  for (const url of [...years.map((y) => y.plan), ...sheets]) assert.match(url, /^https:\/\/ac\.utcluj\.ro\//)
  for (const x of rows) {
    assert.ok(x.name && x.credits > 0 && [1, 2].includes(x.semester), x.id)
    assert.ok(plans[x.domain]?.length >= 2, x.name)
  }
  for (const k of topics) {
    assert.ok(extra[k] || subjects[k], k)
    assert.ok(titleFor(k, true))
  }
  assert.ok(plans.af.length >= 26)
  assert.ok(plans.af.includes("maxflow"))
  assert.equal(rows.find((r) => r.id === "CALC-2-16").domain, "af")
  assert.deepEqual(selectTopics("af", "Teorema flux maxim - tăietură minimă", ["physics"], 0).topics, [
    "maxflow",
  ])
})
test("Each topic yields diagrams, complete explanations and four different answers for 200 seeds", () => {
  for (const k of topics)
    for (let n = 0; n < 200; n++) {
      const q = extra[k] ? generateExtra(k, (n * 4944893) >>> 0, n) : problem(k, n, true, n)
      assert.ok(q.picture?.kind && q.why.length > 8 && q.prompt, k)
      assert.equal(q.choices.length, 4, k)
      assert.equal(new Set(q.choices.map((v) => JSON.stringify(v))).size, 4, k)
      assert.ok(q.correct >= 0 && q.correct <= 3, k)
      assert.doesNotMatch(JSON.stringify(q), /NaN|undefined|Infinity|null|profesoar|lector universitar/, k)
      if (q.picture.kind === "table")
        for (const row of q.picture.rows) assert.equal(row.length, q.picture.rows[0].length, k)
    }
})
test("Every family supports a varied mixed test without repeating diagrams and questions", () => {
  for (const [d, ts] of Object.entries(plans)) {
    const q = createSet(ts, 827745, 20, true)
    assert.equal(q.length, 20, d)
    assert.equal(new Set(q.map((item) => JSON.stringify([item.prompt, item.picture]))).size, 20, d)
    assert.ok(q.every((item) => ts.includes(item.topic)))
  }
  const set = createSet(plans.af, 23, 40, true)
  assert.equal(set.length, 40)
  assert.deepEqual(set, createSet(plans.af, 23, 40, true))
  assert.notDeepEqual(set, createSet(plans.af, 1285, 40, true))
})
test("Maximum flow by exhaustive feasible integral flows, knapsack by independent dynamic programming and AVL by insertion", () => {
  for (let n = 1; n < 130; n++) {
    const seed = n * 347219
    const f = generateExtra("maxflow", seed, n)
    const [p, q, h, u, v] = f.picture.values
    let max = 0
    for (let x = 0; x <= p; x++)
      for (let y = 0; y <= q; y++)
        for (let z = 0; z <= h; z++) if (x >= z && x - z <= u && y + z <= v) max = Math.max(max, x + y)
    assert.equal(Number(f.choices[f.correct]), max)
    const k = generateExtra("dp", seed, n)
    const capacity = Number(k.prompt.match(/capacitate (\d+)/)[1])
    const [, w, val] = k.picture.rows
    const best = Array(capacity + 1).fill(0)
    for (let i = 1; i < w.length; i++)
      for (let j = capacity; j >= Number(w[i]); j--)
        best[j] = Math.max(best[j], Number(val[i]) + best[j - Number(w[i])])
    assert.equal(Number(k.choices[k.correct]), best[capacity])
    const tree = generateExtra("avlTree", seed, n)
    const keys = tree.picture.values.slice(0, 3).sort((a, b) => a - b)
    const expected = [keys[1], keys[0], keys[2]],
      last = tree.picture.values[3]
    let i = 0
    while (expected[i] !== undefined) i = 2 * i + (last < expected[i] ? 1 : 2)
    expected[i] = last
    assert.deepEqual(
      tree.choices[tree.correct].labels,
      Array.from(expected, (x) => (x ? String(x) : "")),
    )
  }
})
