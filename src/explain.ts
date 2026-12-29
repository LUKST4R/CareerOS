type Sources = { path: string; body: string }[]
const langs: Record<string, string> = {
  c: "C",
  h: "C",
  cpp: "C++",
  cxx: "C++",
  hpp: "C++",
  cc: "C++",
  py: "Python",
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  ts: "TypeScript",
  tsx: "TypeScript",
  kt: "Kotlin",
  java: "Java",
  rs: "Rust",
  go: "Go",
  cs: "C#",
  swift: "Swift",
  php: "PHP",
  css: "CSS",
  html: "HTML",
  scss: "SCSS",
  sql: "SQL",
  vue: "Vue",
  dart: "Dart",
  rb: "Ruby",
  v: "Verilog",
  vhd: "VHDL",
  asm: "Assembly",
  r: "R",
  ipynb: "Jupyter",
  sh: "Shell",
  ino: "Arduino",
}
export const language = (path: string) => {
  const ext = path.split(".").pop()!.toLowerCase()
  return Object.hasOwn(langs, ext) ? langs[ext] : ""
}
const unique = (v: string[]) => Array.from(new Set(v.filter(Boolean)))
function clean(line: string) {
  return line
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]*>|[*~\x60]/g, "")
    .replace(/^[-#>\s]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 420)
}
export function summary(text: string, title: string) {
  const lines = text
    .replace(/\x60{3}[\s\S]*?\x60{3}/g, "")
    .split(/\r?\n/)
    .filter((s) => !/^(\s*#|!|\|)/.test(s))
  return (
    lines
      .map(clean)
      .find(
        (s) =>
          s.length >= 18 &&
          !s.startsWith("http") &&
          s.toLowerCase() !== title.toLowerCase() &&
          !/^(npm |python |git clone|MIT License)/i.test(s),
      ) || ""
  )
}
const testsRegex = /(^|[/. _-])(tests?|specs?|__tests__)([/. _-]|$)/i
export function explain(
  name: string,
  paths: string[],
  sources: Sources,
  ro = true,
  description = "",
  readme = "",
) {
  const t = (r: string, e: string) => (ro ? r : e)
  const files = new Map(sources.map((x) => [x.path, x.body]))
  const md = readme || sources.find((x) => /^readme(\.\w+)?$/i.test(x.path))?.body || ""
  const sorted = paths
    .slice()
    .sort((a, b) => a.split("/").length - b.split("/").length || a.length - b.length)
  const code = sorted.filter((x) => language(x)),
    tech = unique(code.map(language))
  let pkg: any = {}
  try {
    pkg = JSON.parse(files.get("package.json") || "{}") || {}
  } catch {}
  const tools = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
  const libs = unique([
    ...tools.filter((v) =>
      /^(next|vinext|react|vue|express|svelte|vite|electron|fastify|nuxt|@angular\/core|tailwindcss|prisma|mongoose|three)$/i.test(
        v,
      ),
    ),
    ...Object.entries({
      Dockerfile: "Docker",
      "CMakeLists.txt": "CMake",
      "Cargo.toml": "Cargo",
      "pom.xml": "Maven",
      "go.mod": "Go",
      "requirements.txt": "Python",
    })
      .filter(([f]) => paths.includes(f))
      .map(([, v]) => v),
  ])
  const components: [RegExp, string, string][] = [
    [
      /^(?:src\/)?(?:app\/)?(?:main|index|app|page|server|program)\.(?:c|cpp|cs|py|java|ts|js|tsx|jsx|html|rs|go)$/i,
      "Pornirea aplicației",
      "Entry point",
    ],
    [/(^|\/)(components?|views?|pages?|screens?|ui|templates?)\//i, "Interfața", "Interface"],
    [/(^|\/)(api|controllers?|routes?|endpoints?|handlers?)\//i, "Cereri și rute", "Requests and routes"],
    [
      /(^|\/)(models?|schema|database|data|migrations|prisma|drizzle)\/|\.sql$/i,
      "Structura datelor",
      "Data layer",
    ],
    [
      /(^|\/)(services?|lib|utils?|helpers?|core|logic|algorithms?)\//i,
      "Logică și funcții auxiliare",
      "Logic and helpers",
    ],
    [testsRegex, "Teste", "Tests"],
    [
      /^(CMakeLists.txt|Makefile|package.json|requirements.txt|Cargo.toml|go.mod|pom.xml|pyproject.toml|.*\.csproj)$/i,
      "Configurare",
      "Configuration",
    ],
    [/^(docs?\/|README\.)/i, "Documentație", "Documentation"],
    [/\.(?:svg|png|jpe?g|woff2|webp|gif)$/i, "Resurse vizuale", "Visual assets"],
  ]
  const groups = components
    .map(([pattern, r, e]) => ({ name: t(r, e), paths: sorted.filter((p) => pattern.test(p)) }))
    .filter((x) => x.paths.length)
  const primary =
    sorted.find((p) => components[0][0].test(p)) ||
    code.find((p) => !testsRegex.test(p) && !/\.(css|h|hpp)$/i.test(p)) ||
    code[0]
  const rest = code.filter((p) => !groups.some((g) => g.paths.includes(p)))
  if (rest.length) groups.push({ name: t("Fișiere sursă", "Source files"), paths: rest })
  const functions = unique(
    sources
      .filter((x) => language(x.path) && !testsRegex.test(x.path))
      .flatMap((x) =>
        Array.from(
          x.body
            .slice(0, 90000)
            .matchAll(
              /(?:^|\n)\s*(?:(?:static|export|public|async|private|const|inline)\s+)*(?:int|float|char|void|double|long|bool|def|function|class|func|fn)\s+\**([a-zA-Z_]\w*)\s*[(:{]/g,
            ),
          (m) => m[1],
        ),
      ),
  )
    .filter((x) => x !== "main")
    .slice(0, 8)
  const commands: string[] = []
  const safe = (p: string) =>
    /^[a-zA-Z0-9_/.-]+$/.test(p) && !p.startsWith("-") && !p.split("/").includes("..")
  const npm = paths.includes("pnpm-lock.yaml") ? "pnpm" : paths.includes("yarn.lock") ? "yarn" : "npm"
  const scripts = pkg.scripts || {}
  if (paths.includes("package.json")) {
    commands.push(npm + (paths.includes("package-lock.json") && npm === "npm" ? " ci" : " install"))
    const key = ["dev", "start", "serve", "build"].find((k) => typeof scripts[k] === "string")
    if (key) commands.push(npm + " run " + key)
  } else if (paths.includes("CMakeLists.txt")) commands.push("cmake -S . -B build", "cmake --build build")
  else if (paths.includes("Makefile")) commands.push("make")
  else if (paths.includes("Cargo.toml")) commands.push("cargo build")
  else if (paths.includes("go.mod") && paths.includes("main.go")) commands.push("go run .")
  else if (primary && safe(primary)) {
    if (language(primary) === "Python") {
      if (paths.includes("requirements.txt")) commands.push("python -m pip install -r requirements.txt")
      commands.push("python " + primary)
    } else if (/\.(c|cpp|cc|cxx)$/i.test(primary)) {
      const src = code.filter((p) => /\.(c|cpp|cc|cxx)$/i.test(p) && !testsRegex.test(p))
      const mains = src.filter((p) => /\bmain\s*\(/.test(files.get(p) || ""))
      if (src.every(safe) && src.length <= 10 && mains.length === 1)
        commands.push(
          (src.some((p) => !/\.c$/i.test(p)) ? "g++ " : "gcc ") + src.join(" ") + " -o app",
          t("# În PowerShell", "# In PowerShell"),
          ".\\app.exe",
        )
    } else if (language(primary) === "JavaScript" && /^(server|index|main)\./.test(primary))
      commands.push("node " + primary)
  }
  const test =
    typeof scripts.test === "string" && !scripts.test.includes("no test specified")
      ? npm + " run test"
      : paths.includes("Cargo.toml")
        ? "cargo test"
        : paths.includes("go.mod")
          ? "go test ./..."
          : paths.some((p) => /(^|\/)test_.+\.py$/.test(p))
            ? "python -m pytest"
            : ""
  const topic =
    description.trim() ||
    summary(md, name) ||
    (typeof pkg.description === "string" ? pkg.description.trim() : "")
  const useCode = sources
    .filter((x) => language(x.path))
    .map((x) => x.body.slice(0, 20000))
    .join("\n")
  const evidence: [RegExp, string, string][] = [
    [
      /\bf(open|gets|printf|scanf)\s*\(|\b(open|readFileSync|writeFileSync)\s*\(/,
      "lucrează cu fișiere",
      "works with files",
    ],
    [/\b(qsort|sorted|sort)\s*\(/, "sortează date", "sorts data"],
    [/\b(plt\.plot|plt\.bar|plt\.scatter|plt\.hist)\s*\(/, "reprezintă datele grafic", "plots data"],
    [
      /\b(localStorage|sessionStorage)\.setItem\s*\(/,
      "salvează date în browser",
      "stores data in the browser",
    ],
    [
      /\b(addEventListener|onClick|onChange)\b/,
      "răspunde la evenimente din interfață",
      "responds to interface events",
    ],
    [/<link\b[^>]*stylesheet/i, "încarcă stiluri pentru pagina web", "loads styles for the web page"],
    [/\bf(read|write)\s*\(/, "lucrează cu fișiere binare", "works with binary files"],
    [/\b(malloc|calloc|realloc)\s*\(/, "alocă memorie dinamic", "allocates memory dynamically"],
    [/\b(sqlite3|postgresql|mysql|prisma)\b/i, "folosește o bază de date", "uses a database"],
    [/\bscanf\s*\(|\bcin\s*>>|\binput\s*\(/, "citește date de la tastatură", "reads input from the terminal"],
    [/\bfetch\s*\(|\brequests\.(get|post)\(/, "face cereri HTTP", "sends HTTP requests"],
    [/\bpthread_create\s*\(|std::thread/, "folosește fire de execuție", "uses multiple threads"],
  ]
  const actions = evidence.filter(([p]) => p.test(useCode)).map(([, r, e]) => t(r, e))
  const stack = unique([...tech, ...libs])
  const fallback = code.length
    ? t("Proiect în ", "Project in ") +
      tech.slice(0, 3).join(", ") +
      (primary ? t(", cu fișierul principal ", ", with main file ") + primary : "") +
      "."
    : t("Fișierele proiectului ", "Files for ") + name + "."
  const about = topic || fallback
  if (/\bf(read|write)\s*\(/.test(useCode) && actions[0] === t("lucrează cu fișiere", "works with files"))
    actions.shift()
  const detail = actions.length
    ? t("Codul ", "The code ") + new Intl.ListFormat(ro ? "ro" : "en").format(actions) + "."
    : ""
  const features =
    md
      .split(
        /^#{1,4}\s+(?:features|funcționalități|funcționalitate|what it does|overview|ce face|caracteristici).*$/im,
      )[1]
      ?.split(/^#/m)[0]
      .split("\n")
      .filter((x) => /^\s*[-*+] /.test(x))
      .map(clean)
      .filter(Boolean)
      .slice(0, 5) || []
  return {
    about,
    stack,
    detail,
    groups,
    functions,
    commands,
    test,
    features,
    primary,
    codeCount: code.length,
  }
}
export function generateReadme(
  name: string,
  paths: string[],
  sources: Sources,
  ro: boolean,
  description = "",
) {
  const t = (r: string, e: string) => (ro ? r : e)
  const info = explain(name, paths, sources, ro, description)
  const lines = ["# " + name, "", info.about]
  const inline = (s: string) =>
    String.fromCharCode(96) + s.replace(/[\x60\n\r]/g, "") + String.fromCharCode(96)
  if (info.detail) lines.push("", info.detail)
  if (info.features.length)
    lines.push("", t("## Funcționalități", "## Features"), "", ...info.features.map((f) => "- " + f))
  if (info.stack.length) lines.push("", t("## Tehnologii", "## Technologies"), "", info.stack.join(" · "))
  if (info.groups.length)
    lines.push(
      "",
      t("## Structura proiectului", "## Project structure"),
      "",
      ...info.groups.map(
        (g) =>
          "- **" +
          g.name +
          "** · " +
          g.paths.slice(0, 4).map(inline).join(", ") +
          (g.paths.length > 4 ? " …" : ""),
      ),
    )
  else lines.push("", t("## Fișiere", "## Files"), "", ...paths.slice(0, 10).map((p) => "- " + inline(p)))
  if (info.functions.length)
    lines.push(
      "",
      t("## Funcții și clase", "## Functions and classes"),
      "",
      info.functions.map(inline).join(", "),
    )
  const fence = String.fromCharCode(96).repeat(3)
  if (info.commands.length)
    lines.push(
      "",
      t("## Pornire", "## Getting started"),
      "",
      t(
        "Din directorul proiectului, după instalarea instrumentelor necesare, poți încerca următoarele comenzi.",
        "From the project directory, with the required tools installed, try the following commands.",
      ),
      "",
      fence + "sh",
      ...info.commands,
      fence,
    )
  else if (paths.includes("index.html"))
    lines.push(
      "",
      t("## Pornire", "## Getting started"),
      "",
      t("Deschide index.html în browser.", "Open index.html in your browser."),
    )
  if (info.test) lines.push("", t("## Testare", "## Testing"), "", fence + "sh", info.test, fence)
  return lines.join("\n") + "\n"
}
