import type { Repo } from "./core"
const load = async (path: string) =>
  import(/* webpackIgnore: true */ /* @vite-ignore */ window.location.origin + path)
export async function readText(file: File, engine?: any, course = false) {
  const cap = course ? 70000 : 35000
  if (file.size > 8e6) throw Error("8 MB maximum")
  if (!file.name.toLowerCase().endsWith(".pdf")) return (await file.text()).slice(0, cap)
  const lib = engine || (await load("/vendor/pdf.min.mjs"))
  if (!engine) lib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.mjs"
  const task = lib.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
    standardFontDataUrl: engine ? "node_modules/pdfjs-dist/standard_fonts/" : "/vendor/fonts/",
  })
  let text = ""
  try {
    const pdf = await task.promise
    for (let i = 1; i <= Math.min(course ? 100 : 20, pdf.numPages) && text.length < cap; i++) {
      const page = await pdf.getPage(i),
        result = await page.getTextContent()
      let y: number | undefined
      for (const a of result.items) {
        if (!a.str) continue
        if (y !== undefined && Math.abs(y - a.transform[5]) > 4) text += "\n"
        text += a.str + (a.hasEOL ? "\n" : " ")
        y = a.transform[5]
      }
      text += "\n"
    }
  } finally {
    await task.destroy()
  }
  if (!text.trim()) throw Error("PDF: no readable text / fără text lizibil")
  return text.trim().slice(0, cap)
}
type Source = { path: string; body: string }
const ext: Record<string, string> = {
  c: "C",
  h: "C",
  cpp: "C++",
  hpp: "C++",
  cc: "C++",
  java: "Java",
  js: "JavaScript",
  jsx: "JavaScript",
  ts: "TypeScript",
  py: "Python",
}
const lang = (path: string) => ext[path.toLowerCase().split(".").pop() || ""]
const keep = (path: string) =>
  !/(node_modules|\.git\/|vendor\/|dist\/|build\/|\.min\.|__pycache__)/i.test(path) &&
  (lang(path) ||
    /readme|lcov.info|coverage-summary.json|^(\.github|package.json|makefile|ci\.yml)/i.test(path))
export async function fromFiles(files: File[]) {
  return Promise.all(
    files
      .filter((f) => keep(f.webkitRelativePath || f.name) && f.size < 120000)
      .slice(0, 30)
      .map(async (f) => ({ path: f.webkitRelativePath || f.name, body: await f.text() })),
  )
}
export async function gh(path: string): Promise<any> {
  const r = await fetch("https://api.github.com/" + path, { signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw Error("GitHub API · " + r.status)
  return await r.json()
}
export function gitName(str: string) {
  return str
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/\/$/, "")
    .replace(/\.git$/, "")
}
export async function collect(input: string) {
  const name = gitName(input)
  if (!/^[\w.-]+\/[\w.-]+$/.test(name)) throw Error("owner/repository")
  const res = await gh("repos/" + name + "/git/trees/HEAD?recursive=1")
  const paths: string[] = res.tree
    .filter((item: any) => item.type === "blob" && item.size < 120000 && keep(item.path))
    .map((item: any) => item.path)
  paths.sort((a, b) => Number(!!lang(a)) - Number(!!lang(b)) || a.length - b.length)
  const files: Source[] = []
  for (let i = 0; i < Math.min(24, paths.length); i += 4)
    await Promise.all(
      paths.slice(i, Math.min(24, i + 4)).map(async (path) => {
        const r = await fetch(
          "https://raw.githubusercontent.com/" +
            name +
            "/HEAD/" +
            path.split("/").map(encodeURIComponent).join("/"),
          { signal: AbortSignal.timeout(14000) },
        )
        if (r.ok) files.push({ path, body: (await r.text()).slice(0, 120000) })
      }),
    )
  return files
}
const grammar = new Map<string, any>()
export async function analyze(name: string, files: Source[], source?: string, engine?: any): Promise<Repo> {
  const { Parser, Language } = engine || (await load("/vendor/tree-sitter.js?v=2"))
  await Parser.init()
  const parser = new Parser()
  let lines = 0,
    branches = 0,
    funcs = 0,
    errors = 0,
    largest = 0,
    tests = 0,
    docs = "",
    largestFn = "",
    long = 0
  const langs: Record<string, number> = {},
    skills = new Set<string>()
  let coverage: number | undefined
  const code = files.filter((f) => lang(f.path))
  if (!code.length) throw Error("No supported source files / Nu am găsit fișiere sursă")
  for (const { path, body } of files) {
    if (/readme/i.test(path)) docs = body
    if (path.endsWith("coverage-summary.json"))
      try {
        const n = JSON.parse(body).total.lines.pct
        if (Number.isFinite(n)) coverage = n
      } catch {}
    if (path.endsWith("lcov.info")) {
      const sum = (r: RegExp) => Array.from(body.matchAll(r)).reduce((a, m) => a + Number(m[1]), 0)
      if (sum(/^LF:(\d+)/gm)) coverage = Math.round((sum(/^LH:(\d+)/gm) * 100) / sum(/^LF:(\d+)/gm))
    }
    const language = lang(path)
    if (!language) continue
    const id = language === "C++" ? "cpp" : language.toLowerCase()
    if (!grammar.has(id))
      grammar.set(
        id,
        await Language.load(engine ? "public/vendor/" + id + ".wasm" : "/vendor/" + id + ".wasm"),
      )
    parser.setLanguage(grammar.get(id))
    const tree = parser.parse(body)
    if (!tree) continue
    const root = tree.rootNode
    const count = body.split("\n").filter((l) => l.trim() && !/^\s*(\/\/|\/\*|\* |# )/.test(l)).length
    langs[language] = (langs[language] || 0) + count
    lines += count
    largest = Math.max(largest, count)
    const fns = root.descendantsOfType([
      "function_definition",
      "function_declaration",
      "method_definition",
      "method_declaration",
      "arrow_function",
    ])
    funcs += fns.length
    for (const fn of fns) {
      const n = fn.endPosition.row - fn.startPosition.row
      const ident =
        fn.childForFieldName("name") || fn.childForFieldName("declarator")?.descendantsOfType("identifier")[0]
      if (ident && (!largestFn || largestFn === "main" || (n > long && ident.text !== "main"))) {
        largestFn = ident.text.slice(0, 50)
        long = n
      }
    }
    if (root.hasError) errors++
    if (!root.hasError && count >= 4 && fns.length) skills.add(language)
    branches += root.descendantsOfType([
      "if_statement",
      "for_statement",
      "while_statement",
      "case_statement",
      "catch_clause",
      "conditional_expression",
      "elif_clause",
    ]).length
    if (/(^|[/_.-])(tests?|spec)([/_.-]|$)/i.test(path) && /assert|expect|TEST\(|test\(|it\(/.test(body))
      tests++
    tree.delete()
  }
  parser.delete()
  if (!lines) throw Error("Empty source / Cod gol")
  const complexity = +(1 + branches / Math.max(1, funcs)).toFixed(1),
    notes: string[] = []
  if (docs.length < 400) notes.push("docs")
  if (!tests) notes.push("test")
  if (largest > 300 || long > 50 || code.length === 1) notes.push("split")
  if (errors) notes.push("parse")
  if (complexity > 7) notes.push("branches")
  const scores = [
    Math.max(
      20,
      100 - 25 * (code.length === 1 ? 1 : 0) - 25 * (largest > 300 ? 1 : 0) - 20 * (long > 50 ? 1 : 0),
    ),
    Math.max(5, Math.round(100 - Math.max(0, complexity - 2) * 5 - (errors * 50) / code.length)),
    Math.min(100, Math.round(docs.length / 8)),
    coverage ?? Math.min(90, tests * 35),
    Math.round(100 * (1 - errors / code.length)),
  ]
  for (const k of Object.keys(langs)) langs[k] = Math.round((langs[k] * 100) / lines)
  const question = largestFn
    ? "What does " + largestFn + " do, and how would you test its edge cases?"
    : "Explain the main data flow and propose a test for " + name + "."
  return {
    name,
    lines,
    complexity,
    langs,
    scores,
    score: Math.round(scores.reduce((a, b) => a + b) / 5),
    notes,
    question,
    files: code.length,
    coverage,
    skills: Array.from(skills),
    source,
  }
}
