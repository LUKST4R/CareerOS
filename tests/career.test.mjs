import test from "node:test"
import assert from "node:assert/strict"
import * as C from "../src/core.ts"
import { analyze } from "../src/analysis.ts"
import * as engine from "web-tree-sitter"
import * as I from "../src/interview.ts"
import vm from "node:vm"
import fs from "node:fs"
const demo = C.student(true)
test("demo and personal workspaces are independent", () => {
  const store = C.initial()
  assert.deepEqual(C.metrics(store.sample), { value: 61, skills: 12, exams: 0, count: 18 })
  assert.equal(C.metrics(store.personal).value, 0)
  assert.equal(C.ranked(store.sample)[0].company, "Google")
  assert.equal(C.ranked(store.sample)[0].location, "Cluj-Napoca, RO")
  assert.equal(C.extract("C++ C# CSS").includes("C"), false)
  assert.deepEqual(
    C.extract("C Linux API testing mysql GitHub").sort(),
    ["C", "Git", "Linux", "REST APIs", "SQL", "Unit testing"].sort(),
  )
})
test("proof outweighs CV, simulation is non-destructive", () => {
  const j = demo.jobs[0]
  const s = C.student(),
    a = C.match(s, j)
  s.cv = "C++"
  const b = C.match(s, j),
    c = C.match(s, j, ["C++"])
  assert.ok(a.score < b.score && b.score < c.score)
  assert.equal(C.verified(s).length, 0)
  assert.equal(C.match({ ...s, skillTests: ["C++"] }, j).score, c.score)
  assert.ok(!C.tailor(s, j).includes("Python"))
})
test("profile edits preserve the stored grades without adding scores", () => {
  const marks = { records: { c: { final: "10" } }, options: {} }
  const old = C.record(C.student(), { marks })
  const s = C.record(old, { skillTests: ["C", "Linux"] })
  assert.deepEqual(s.marks, marks)
  assert.equal(old.skillTests.length, 0)
  assert.equal(s.skillTests.length, 2)
  assert.equal("xp" in s, false)
})
test("Tree-sitter parses six languages, complexity and measured coverage", async () => {
  const source = [
    ["test.c", "int square(int x) {\n if(x==0)return 0;\n return x*x;\n}"],
    ["f.cpp", "int fn(int i){\nint x=i;\nreturn x;\n}"],
    ["f.js", "function add(a,b){\nlet c=a+b;\nreturn c;\n}"],
    ["f.ts", "function sum(a:number,b:number){\nlet c=a+b;\nreturn c;\n}"],
    ["f.java", "class A{\n int add(int a){\n return a+2;\n}\n}"],
    ["f.py", "def inc(x):\n y=x\n y+=1\n return y"],
    ["lcov.info", "LF:10\nLH:7"],
  ]
  const r = await analyze(
    "example",
    source.map(([path, body]) => ({ path, body })),
    undefined,
    engine,
  )
  assert.equal(r.files, 6)
  assert.equal(r.skills.length, 6)
  assert.equal(r.coverage, 70)
  assert.ok(r.complexity > 1)
  assert.ok(r.question.includes("square") || r.question.includes("inc"))
  const invalid = await analyze(
    "wrong",
    [{ path: "bad.c", body: "int main( {\n int x;\n return x;\n}" }],
    undefined,
    engine,
  )
  assert.equal(invalid.skills.length, 0)
  assert.ok(invalid.notes.includes("parse"))
  assert.equal(invalid.coverage, undefined)
})
const runtime = fs.readFileSync("public/vendor/run.js", "utf8")
function run(code, tests) {
  let answer
  const ctx = vm.createContext({
    console,
    TextDecoder,
    TextEncoder,
    setTimeout,
    clearTimeout,
    postMessage: (a) => (answer = a),
  })
  ctx.self = ctx
  ctx.data = { code, tests }
  vm.runInContext(runtime + ";self.onmessage({data});", ctx, { timeout: 5000 })
  return JSON.parse(JSON.stringify(answer))
}
test("isolated interpreter validates positive, negative, zero and syntax error", () => {
  const expressions = [
    'int sum=0; if(n<0)n=-n; while(n){sum+=n%10;n/=10;} printf("%d",sum);',
    'int f=1;for(int i=2;i<=n;i++)f*=i;printf("%d",f);',
    'int p=n>1;for(int i=2;i*i<=n;i++)if(n%i==0)p=0;printf("%d",p);',
  ]
  I.challenges.forEach(({ code, tests, expected }, i) => {
    const a = run(code.replace(/\/\/[^\n]*/, expressions[i]), tests)
    assert.deepEqual(a.outputs, expected, a.error)
    assert.notDeepEqual(run(code, tests).outputs, expected)
  })
  assert.ok(run("int main(){ bad syntax }", ["1"]).error)
})
test("technical answer and adaptive follow-up", () => {
  const answer = "stack memory is automatic and heap uses malloc and free"
  assert.equal(I.score(I.memory, answer), 100)
  assert.equal(I.score(I.memory, ""), 0)
  assert.notEqual(I.fallbackFollow(I.memory, answer).q, I.fallbackFollow(I.memory, "").q)
})
test("concept search works across Romanian and English terminology", () => {
  const query = C.topicVector("baze de date")
  assert.ok(
    C.similarity(query, C.topicVector("database engineering")) >
      C.similarity(query, C.topicVector("mobile app")),
  )
  assert.equal(C.similarity(query, C.topicVector("")), 0)
})
test("extracts PDF text without retaining the original document", async () => {
  const { readText } = await import("../src/analysis.ts")
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs")
  let raw = "%PDF-1.4\n"
  const offsets = []
  const body = "BT /F1 14 Tf 50 700 Td (Student CV Python SQL) Tj ET"
  const parts = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + body.length + " >>\nstream\n" + body + "\nendstream",
  ]
  parts.forEach((v, i) => {
    offsets.push(raw.length)
    raw += i + 1 + " 0 obj\n" + v + "\nendobj\n"
  })
  const start = raw.length
  raw +=
    "xref\n0 6\n0000000000 65535 f \n" +
    offsets.map((n) => String(n).padStart(10, "0") + " 00000 n \n").join("") +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    start +
    "\n%%EOF"
  assert.match(await readText(new File([raw], "cv.pdf"), pdf), /Student CV Python SQL/)
})
import { sets, generate, mark } from "../src/quizzes.ts"
import labs from "../src/labs.json" with { type: "json" }
import keys from "./solutions.json" with { type: "json" }
test("quiz variants and server scoring", () => {
  assert.equal(sets.length, 300)
  for (const { key } of sets) {
    const q = generate(key, true)
    assert.equal(q.length, 4)
    assert.equal(
      mark(
        key,
        q.map((i) => i.correct),
      ),
      100,
    )
    assert.equal(
      mark(
        key,
        q.map((i) => i.values.find((n) => n !== i.correct)),
      ),
      0,
    )
    assert.equal(mark(key, []), -1)
    q.forEach((v, i) => {
      assert.equal(new Set(v.values).size, 4)
      assert.deepEqual(v.values, generate(key, false)[i].values)
    })
  }
})
labs.forEach((lab, i) =>
  test("C lab " + (i + 1), () => {
    const a = run(lab.code.replace("// ...", keys[i]), lab.tests)
    assert.deepEqual(a.outputs, lab.expected, a.error)
  }),
)
