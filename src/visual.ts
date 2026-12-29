export type Edge = [number, number, number]
export type Diagram =
  | import("./extra").Drawing
  | { kind: "graph"; names: string; edges: Edge[] }
  | { kind: "forest"; names: string; parents: number[]; ranks: number[]; labels?: string[] }
  | { kind: "table"; rows: string[][] }
  | { kind: "array"; values: number[]; marker?: number; start?: number }
  | { kind: "code"; lines: string[] }
  | { kind: "circuit"; a: number; b: number; c: number; op: string }
  | { kind: "series"; askVoltage?: boolean; u: number; a: number; b: number }
  | { kind: "plot"; slope: number; y: number }
  | { kind: "map"; labels: string[]; center: string }
export type Option = string | Diagram
export type Problem = {
  topic: string
  prompt: string
  picture: Diagram
  choices: Option[]
  correct: number
  why: string
}
type Translate = (ro: string, en: string) => string
export type Definition = { term: string; definition: string }
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
export const subjects: Record<string, [string, string, RegExp]> = {
  prim: [
    "Prim",
    "Prim",
    /\bprim(?:'s|’s)?\b(?=\s*(?:algorithm|mst|kruskal|[.(,:]|$))|(?:algoritm\w*|lui|kruskal|mst)\s+(?:lui )?prim\b|\bprim\s+(si|and|sau)\s+kruskal/,
  ],
  kruskal: ["Kruskal", "Kruskal", /kruskal/],
  union: [
    "Mulțimi disjuncte",
    "Disjoint sets",
    /disjoint.?set|union.?find|multimi disjuncte|compresia (drum|cai)|path compression|union by rank|reuniune dupa rang/,
  ],
  budget: [
    "Complexitate și MIPS",
    "Complexity & MIPS",
    /mips|complexita|complexity|exponential|asymptotic|asimptotic/,
  ],
  paths: ["Drumuri minime", "Shortest paths", /dijkstra|drumuri? (minim|de cost)|shortest path/],
  walk: [
    "Parcurgeri BFS și DFS",
    "BFS & DFS",
    /\bbfs\b|\bdfs\b|parcurgerea graf|in latime|in adancime|breadth.first|depth.first/,
  ],
  sort: ["Sortări", "Sorting", /sortare|sortari|\bsort\b|sorting|quicksort|mergesort|bubblesort/],
  heap: ["Heap binar", "Binary heap", /heap|coada de priorit|priority queue/],
  queue: ["Stive și cozi", "Stacks & queues", /\bstiv[a-e]|cozi|coada|lifo|fifo|stack|queue/],
  ptr: [
    "Pointeri și memorie",
    "Pointers & memory",
    /pointer|adresa de memorie|aritmetica adreselor|malloc|\btablouri\b|vectori in c/,
  ],
  code: [
    "Programare",
    "Programming",
    /programarea calculatoarelor|programming|bucle|iteratii|limbajul c|c\+\+|\bfor\s*\(/,
  ],
  calls: ["Recursivitate", "Recursion", /recursi|recursiv|stiva de apeluri/],
  js: ["JavaScript", "JavaScript", /javascript|typescript|array\.map|array\.filter/],
  react: ["React", "React", /\breact\b|\busestate\b/],
  python: ["Python", "Python", /python|\brange\(/],
  logic: [
    "Circuite logice",
    "Logic circuits",
    /porti logice|digital logic|digital electronics|logic[ae] (digital|combinational)|circuite digitale|vhdl|fpga|boolean|bool(eana)?\b|sisteme digitale/,
  ],
  matrix: [
    "Algebră liniară",
    "Linear algebra",
    /algebr|matric|determinant|linear algebra|matrice|sisteme liniare/,
  ],
  calculus: [
    "Analiză matematică",
    "Calculus",
    /analiza matematica|derivat|derivative|calcul(us)? diferential|integrale/,
  ],
  physics: [
    "Fizică și electricitate",
    "Physics & electricity",
    /fizica|physics|legea lui ohm|rezistenta electrica|electrotehnica|electric circuits|kirchhoff/,
  ],
  stats: [
    "Probabilități și statistică",
    "Probability & statistics",
    /statistic|probabilit|combinatorica|frecvent[ae] relativa/,
  ],
  sql: ["SQL", "SQL", /\bsql\b|postgres|baze de date|database|group by|inner join/],
  net: ["Rețele", "Networks", /retele|networking|subnet|ipv4|tcp\/ip|masca de retea/],
  os: [
    "Sisteme de operare",
    "Operating systems",
    /sisteme de operare|operating system|planificarea proceselor|fcfs|round robin|scheduling/,
  ],
  ml: [
    "Învățare automată",
    "Machine learning",
    /machine learning|invatare automata|matrice de confuzie|confusion matrix|clasificator/,
  ],
  binary: [
    "Reprezentarea numerelor",
    "Number systems",
    /binar[e]?\b|two.s complement|complement fata de 2|sisteme de numeratie|reprezentarea numerelor/,
  ],
  oop: [
    "Programare orientată pe obiecte",
    "Object-oriented programming",
    /\boop\b|\bpoo\b|orientat[a]? pe obiecte|polimorfi|inheritance|mostenire|\bjava\b/,
  ],
  web: ["Interfețe web", "Web interfaces", /\bhtml\b|\bcss\b|dezvoltare web/],
  git: ["Git", "Git", /\bgit\b|controlul versiunilor/],
  api: ["HTTP și REST", "HTTP & REST", /\brest api|http requests|coduri http/],
  linux: ["Linux", "Linux", /linux|chmod|unix/],
  container: ["Docker", "Docker", /docker|dockerfile/],
  checks: ["Testare", "Testing", /unit test|testare|testare unitara/],
  threads: ["Fire de execuție", "Threads", /multithreading|concurenta|fire de executie|mutex/],
  pipeline: [
    "Integrare continuă",
    "Continuous integration",
    /ci\/cd|continuous integration|integrare continua/,
  ],
  cyber: [
    "Securitate informatică",
    "Information security",
    /cybersecurity|securitate informatica|securitate cibernetica|controlul accesului/,
  ],
  search: ["Căutare binară", "Binary search", /cautare binara|binary search/],
  tree: [
    "Arbori de căutare",
    "Search trees",
    /binary search tree|arbore binar de cautare|arbori binari|\bbst\b/,
  ],
  economics: ["Economie", "Economics", /economie|economics|costuri fixe|prag de rentabilitate/],
  concepts: ["Concepte din material", "Material concepts", /\b__course_definitions__\b/],
}
const algorithms = [
  "prim",
  "kruskal",
  "union",
  "budget",
  "paths",
  "walk",
  "sort",
  "search",
  "heap",
  "tree",
  "calls",
  "queue",
]
export function detect(name: string, skill: string, body: string, definitions: number) {
  const scan = (raw: string) => {
    const s = fold(raw)
    const topics = Object.keys(subjects).filter((k) => k !== "concepts" && subjects[k][2].test(s))
    if (
      /minimum spanning tree|arbore (partial |de )?(acoperire |de )?(cost )?minim|arbori de acoperire|\bmst\b/.test(
        s,
      ) &&
      !topics.some((t) => t === "prim" || t === "kruskal")
    )
      topics.push("prim", "kruskal")
    if (/\bgraf(ul|uri|uri?lor)?\b|graph theory/.test(s) && !topics.length)
      topics.push("walk", "paths", "prim", "kruskal")
    if (/structuri de date|data structures/.test(s) && !topics.length)
      topics.push("heap", "tree", "queue", "union")
    if (
      /algoritmi fundamentali|fundamental algorithms|proiectarea algoritmilor|^algoritmi$|^algorithms$|^af$/.test(
        s,
      ) &&
      !topics.length
    )
      topics.push(...algorithms)
    return [...new Set(topics)]
  }
  const matched = scan(body)
  if (
    /\bPrim\b/.test(body) &&
    /algori|mst|arbore|graf|kruskal|tree|graph/.test(fold(body + " " + name)) &&
    !matched.includes("prim")
  )
    matched.unshift("prim")
  const named = scan(name)
  const fallback =
    skill === "C" || skill === "C++"
      ? ["code", "ptr"]
      : skill === "Embedded systems"
        ? ["logic", "binary"]
        : scan(skill)
  const options = matched.length ? matched : named.length ? named : definitions >= 2 ? [] : fallback
  return { topics: [...new Set([...options, ...(definitions >= 2 ? ["concepts"] : [])])], matched }
}
function rng(seed: number) {
  return (length: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * length)
  }
}
function mix<T>(list: T[], roll: (n: number) => number) {
  const a = list.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = roll(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
// Vertices use a fixed planar layout. Equal weights deliberately allow multiple legal orders.
export const edges: Edge[] = [
  [0, 1, 3],
  [0, 2, 4],
  [0, 3, 5],
  [1, 2, 3],
  [1, 6, 4],
  [2, 3, 2],
  [2, 4, 2],
  [2, 5, 3],
  [3, 4, 5],
  [3, 5, 3],
  [4, 6, 4],
  [5, 6, 3],
]
// All profiles allow at least three distinct orders from every start vertex, including tied edges.
export const profiles = [
  edges.map((e) => e[2]),
  [4, 1, 3, 1, 4, 1, 3, 4, 1, 3, 1, 3],
  [2, 5, 4, 1, 3, 4, 3, 2, 1, 5, 1, 4],
  [3, 3, 4, 1, 1, 2, 5, 1, 2, 4, 2, 1],
  [2, 5, 4, 2, 2, 4, 3, 5, 3, 1, 5, 2],
  [3, 4, 1, 1, 3, 5, 3, 5, 4, 2, 5, 3],
  [1, 2, 2, 3, 1, 1, 1, 1, 2, 3, 3, 4],
  [2, 4, 1, 3, 5, 1, 2, 3, 5, 1, 3, 2],
  [3, 5, 5, 3, 3, 2, 2, 1, 1, 4, 1, 4],
]
export function eligible(mode: string, E: Edge[], taken: number[], start: number) {
  const sets = Array.from({ length: 7 }, (_, i) => i),
    seen = new Set([start])
  for (const i of taken) {
    const [a, b] = E[i],
      old = sets[b]
    for (let n = 0; n < sets.length; n++) if (sets[n] === old) sets[n] = sets[a]
    seen.add(a)
    seen.add(b)
  }
  const candidates = E.map((_, i) => i).filter((i) => {
    const [a, b] = E[i]
    return mode === "prim" ? seen.has(a) !== seen.has(b) : sets[a] !== sets[b]
  })
  const min = Math.min(...candidates.map((i) => E[i][2]))
  return candidates.filter((i) => E[i][2] === min)
}
export function mst(mode: string, E: Edge[], start: number, roll: (n: number) => number) {
  const good: number[][] = []
  function visit(taken: number[]) {
    if (taken.length === 6) {
      good.push(taken)
      return
    }
    for (const i of eligible(mode, E, taken, start)) visit([...taken, i])
  }
  visit([])
  const three = mix(good, roll).slice(0, 3)
  const bad = three[0].slice()
  const pos = roll(3)
  const allowed = eligible(mode, E, bad.slice(0, pos), start)
  const other = bad.findIndex((x, i) => i > pos && !allowed.includes(x))
  if (other >= 0) [bad[pos], bad[other]] = [bad[other], bad[pos]]
  else bad[pos] = bad.find((x, i) => i !== pos && !allowed.includes(x))!
  return { bad, three, allowed, pos }
}
const table = (...rows: (string | number)[][]): Diagram => ({
  kind: "table",
  rows: rows.map((r) => r.map(String)),
})
const code = (...lines: string[]): Diagram => ({ kind: "code", lines })
const array = (values: number[], marker?: number): Diagram => ({ kind: "array", values, marker })
export function courseValues(body: string) {
  const inputs: number[][] = []
  for (const m of body.matchAll(/(?:^|[\s:=])(?:\[|\{)\s*((?:-?\d{1,3}\s*,\s*){3,8}-?\d{1,3})\s*[\]}]/g)) {
    const v = m[1].split(",").map(Number)
    if (new Set(v).size === v.length) inputs.push(v)
    if (inputs.length === 8) break
  }
  const speeds = Array.from(body.matchAll(/\b(\d{1,3}(?:[., ]\d{3})|\d{1,6})\s*MIPS\b/gi), (m) =>
    Number(m[1].replace(/[., ]/g, "")),
  ).filter((x) => x > 0)
  return { inputs, speeds }
}
// Orders are expressed as edge indices. Verify each step against the same rules as generated items.
export function modelOrders(mode: string) {
  const start = 5
  const orders =
    mode === "prim"
      ? [
          [11, 6, 5, 9, 3, 0],
          [7, 5, 6, 3, 0, 11],
          [9, 5, 6, 11, 3, 0],
          [11, 9, 5, 6, 3, 0],
        ]
      : [
          [6, 5, 11, 7, 9, 3],
          [5, 6, 7, 11, 0, 3],
          [5, 6, 11, 0, 7, 3],
          [6, 5, 11, 3, 9, 0],
        ]
  const checked = orders.map((order) => ({
    order,
    pos: order.findIndex((e, i) => !eligible(mode, edges, order.slice(0, i), start).includes(e)),
  }))
  const { order: bad, pos } = checked.find((x) => x.pos !== -1)!
  return {
    bad,
    pos,
    allowed: eligible(mode, edges, bad.slice(0, pos), start),
    three: checked.filter((x) => x.pos === -1).map((x) => x.order),
  }
}
export function examModel(ro: boolean, seed: number) {
  return ["prim", "union", "kruskal", "budget"].map((k, i) =>
    problem(k, seed + i, ro, 0, [], courseValues(""), true),
  )
}
export function problem(
  topic: string,
  seed: number,
  ro: boolean,
  variant = 0,
  defs: Definition[] = [],
  values = courseValues(""),
  model = false,
): Problem {
  const t: Translate = (r, e) => (ro ? r : e)
  const roll = rng(Math.imul(seed + 379, 1302391) + variant * 1171)
  const sel = (n: number) => variant % n
  function make(prompt: string, picture: Diagram, right: Option, wrong: Option[], why: string): Problem {
    const choices = mix([right, ...wrong], roll)
    return { topic, prompt, picture, choices, correct: choices.indexOf(right), why }
  }
  function num(prompt: string, picture: Diagram, x: number, why: string, decoys: number[] = [], unit = "") {
    const w = [
      ...new Set(
        [...decoys, x + 1, x - 1, x + 2, x + 3, x + 4].filter(
          (z) => z !== x && Number.isFinite(z) && (x < 0 || z >= 0),
        ),
      ),
    ].slice(0, 3)
    return make(
      prompt,
      picture,
      x + unit,
      w.map((y) => y + unit),
      why,
    )
  }
  const a = 3 + roll(7),
    b = 2 + roll(4),
    c = 1 + roll(4),
    n = 4 + roll(6)
  const letters = model ? "abcdefg" : mix("abcdefg".split(""), roll).join("")
  const d = model ? 0 : roll(4)
  const weights = profiles[sel(profiles.length)]
  const E: Edge[] = edges.map(([i, j], k) => [i, j, weights[k] + d])
  const graph: Diagram = { kind: "graph", names: letters, edges: E }
  if (topic === "prim" || topic === "kruskal") {
    const start = model ? 5 : roll(7),
      name = topic === "prim" ? "Prim" : "Kruskal"
    const { bad, three, allowed, pos } = model ? modelOrders(topic) : mst(topic, E, start, roll)
    const edge = (i: number) => "(" + letters[E[i][0]] + ", " + letters[E[i][1]] + ")"
    const show = (a: number[]) => a.map(edge).join("  ")
    const origin = topic === "prim" ? t(", pornind din ", ", starting at ") + letters[start] : ""
    return make(
      t("Care ordine a muchiilor NU poate fi produsă de ", "Which edge order CANNOT be produced by ") +
        name +
        origin +
        t(
          "? La egalitate, poți alege oricare dintre muchiile eligibile.",
          "? Break ties freely among eligible edges.",
        ),
      graph,
      show(bad),
      three.map(show),
      t("La pasul ", "At step ") +
        (pos + 1) +
        t(" poți alege doar ", " the only eligible choices are ") +
        show(allowed) +
        t(", cu costul ", ", with cost ") +
        E[allowed[0]][2] +
        ". " +
        edge(bad[pos]) +
        t(" nu respectă regula. ", " breaks the rule. ") +
        (topic === "prim"
          ? t(
              "Prim alege costul minim între arbore și exterior.",
              "Prim picks a cheapest edge crossing the tree boundary.",
            )
          : t(
              "Kruskal ia cea mai ieftină muchie care unește componente diferite.",
              "Kruskal picks a cheapest edge joining distinct components.",
            )),
    )
  }
  if (topic === "union") {
    const names = model ? "abfqmn" : mix("abfqmn".split(""), roll).join("")
    const forest = (parents: number[]): Diagram => ({
      kind: "forest",
      parents,
      names,
      ranks: [2, 0, 0, 0, 1, 0],
    })
    const [r, p, x, q, s, y] = names
    if (sel(2)) {
      const forest = (parents: number[]): Diagram => ({
        kind: "forest",
        parents,
        names,
        ranks: [2, 0, 0, 0, 1, 0],
      })
      return make(
        t("În ce stare ajunge pădurea dacă execuți ", "What is the final forest after ") +
          "UNION(" +
          y +
          ", " +
          q +
          "), FIND(" +
          y +
          ")" +
          t(
            "? Folosește unirea după rang și compresia completă a căii la fiecare căutare.",
            "? Use union by rank and full path compression on every find.",
          ),
        forest([0, 0, 1, 0, 4, 4]),
        forest([0, 0, 1, 0, 0, 0]),
        [forest([0, 0, 1, 0, 0, 4]), forest([0, 0, 0, 0, 0, 0]), forest([4, 0, 1, 0, 4, 4])],
        "UNION: " +
          s +
          " → " +
          r +
          " (1 < 2). FIND(" +
          y +
          "): " +
          y +
          " → " +
          s +
          " → " +
          r +
          " ⇒ " +
          y +
          " → " +
          r +
          ". " +
          x +
          t(" rămâne sub ", " stays under ") +
          p +
          t(" deoarece căutările nu trec prin el.", " because neither search visits it."),
      )
    }
    return make(
      t("Cum arată pădurea după ", "Which forest results from ") +
        "UNION(" +
        x +
        ", " +
        y +
        ")" +
        t(
          "? Aplică FIND cu compresie completă pe ambele căi, apoi unirea după rang.",
          "? Apply FIND with full path compression to both paths, then union by rank.",
        ),
      forest([0, 0, 1, 0, 4, 4]),
      forest([0, 0, 0, 0, 0, 4]),
      [forest([0, 0, 1, 0, 0, 4]), forest([0, 0, 0, 0, 0, 0]), forest([4, 0, 0, 0, 4, 4])],
      "FIND(" +
        x +
        "): " +
        x +
        " → " +
        p +
        " → " +
        r +
        " ⇒ " +
        x +
        " → " +
        r +
        ". " +
        t("Rangul 2 câștigă în fața rangului 1. ", "Rank 2 wins over rank 1. ") +
        s +
        " → " +
        r +
        ". " +
        y +
        t(" rămâne copilul lui ", " remains a child of ") +
        s +
        t(" până la o nouă căutare.", " until another find."),
    )
  }
  if (topic === "budget") {
    const speed = model
        ? 100000
        : values.speeds[roll(values.speeds.length)] || [5, 50, 500, 5000, 100000, 250000][roll(6)],
      seconds = model ? 3600 : [1, 60, 3600, 7200][roll(4)]
    const budget = speed * 1000000 * seconds
    let k = 0
    while (10 ** (k + 1) <= budget) k++
    const ranges = model
      ? [
          [1, 9],
          [10, 19],
          [20, 49],
          [50, 100],
        ]
      : [
          [1, 5],
          [6, 9],
          [10, 12],
          [13, 16],
          [17, 20],
        ]
    const answer = ranges.findIndex(([l, h]) => k >= l && k <= h)
    const labels = ranges.map(([l, h]) => l + " – " + h)
    return make(
      t(
        "Pentru ce interval al lui n se obține cea mai mare problemă rezolvabilă în timpul dat?",
        "Which interval contains the largest input size n solvable within the time budget?",
      ),
      table(
        [t("Viteză", "Speed"), t("Durată", "Time"), t("Instrucțiuni", "Instructions")],
        [speed + " MIPS", seconds + " s", "10ⁿ"],
      ),
      labels[answer],
      labels.filter((_, i) => i !== answer).slice(0, 3),
      speed +
        " × 10⁶ × " +
        seconds +
        " = " +
        budget.toExponential() +
        ". 10^" +
        k +
        " ≤ " +
        budget +
        " < 10^" +
        (k + 1) +
        ". n = " +
        k +
        ".",
    )
  }
  if (topic === "paths" || topic === "walk") {
    const start = [0, 3, 6, 1][roll(4)]
    const adj = (v: number) =>
      E.filter(([x, y]) => x === v || y === v)
        .map(([x, y, w]) => [x === v ? y : x, w])
        .sort(([x], [y]) => letters[x].localeCompare(letters[y]))
    if (topic === "paths") {
      const dist = Array(7).fill(Infinity),
        prev = Array(7).fill(-1),
        todo = new Set([0, 1, 2, 3, 4, 5, 6])
      dist[start] = 0
      while (todo.size) {
        const v = [...todo].sort((x, y) => dist[x] - dist[y])[0]
        todo.delete(v)
        for (const [u, w] of adj(v))
          if (dist[v] + w < dist[u]) {
            dist[u] = dist[v] + w
            prev[u] = v
          }
      }
      const end = dist.indexOf(Math.max(...dist)),
        path = []
      for (let j = end; j >= 0; j = prev[j]) path.unshift(letters[j])
      return num(
        t("Aplică Dijkstra. Ce cost minim obții de la ", "Use Dijkstra. What is the minimum cost from ") +
          letters[start] +
          t(" la ", " to ") +
          letters[end] +
          "?",
        graph,
        dist[end],
        path.join(" → ") +
          " = " +
          dist[end] +
          ". " +
          t(
            "La fiecare pas fixezi nodul nevizitat cu distanța minimă.",
            "Settle the unvisited node with minimum distance at each step.",
          ),
      )
    }
    const route: number[] = [],
      todo = [start],
      dfs = sel(2)
    while (todo.length) {
      const v = todo.shift()!
      if (route.includes(v)) continue
      route.push(v)
      const next = adj(v).map(([x]) => x)
      if (dfs) todo.unshift(...next)
      else todo.push(...next)
    }
    const seq = route.map((x) => letters[x])
    return make(
      (dfs ? "DFS" : "BFS") +
        t(" din ", " from ") +
        letters[start] +
        t(
          ". În ce ordine descoperi nodurile dacă vizitezi vecinii alfabetic și ignori costurile?",
          ". Which discovery order is correct? Visit neighbors alphabetically and ignore weights.",
        ),
      graph,
      seq.join(" → "),
      [1, 2, 4].map((i) => {
        const z = seq.slice()
        ;[z[i], z[i + 1]] = [z[i + 1], z[i]]
        return z.join(" → ")
      }),
      seq.join(" → ") +
        ". " +
        (dfs
          ? t("Mergi cât mai adânc înainte să revii.", "Explore each subtree before returning.")
          : t("Folosești o coadă și vizitezi pe niveluri.", "Use a queue and visit one level at a time.")),
    )
  }
  if (topic === "sort") {
    const example = values.inputs[roll(values.inputs.length)]
    const vals =
      example && variant % 2 === 0 ? example.slice() : mix([a, a + 2, a + 5, a + 8, a + 9, a + 13], roll)
    if (!example && vals.indexOf(Math.max(...vals)) === 5) vals.reverse()
    const pass = (v: number[]) => {
      const z = v.slice()
      for (let i = 1; i < z.length; i++) if (z[i - 1] > z[i]) [z[i - 1], z[i]] = [z[i], z[i - 1]]
      return z
    }
    const out = pass(vals)
    return make(
      t(
        "Ce vector rezultă după o singură trecere Bubble Sort de la stânga la dreapta, în ordine crescătoare?",
        "Which array results after one left-to-right ascending bubble sort pass?",
      ),
      array(vals),
      array(out),
      [0, 1, vals.length - 2].map((i) => {
        const z = out.slice()
        ;[z[i], z[i + 1]] = [z[i + 1], z[i]]
        return array(z)
      }),
      t(
        "Compari fiecare pereche vecină și o inversezi dacă e în ordine descrescătoare. Maximul ajunge la final.",
        "Compare adjacent values and swap inversions. The largest value moves to the end.",
      ) +
        " [" +
        out.join(", ") +
        "]",
    )
  }
  if (topic === "search") {
    const data = Array.from({ length: 11 }, (_, i) => a + i * b),
      idx = [0, 3, 4, 6, 8, 10][roll(6)]
    let lo = 0,
      hi = 10
    const path = []
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2)
      path.push(mid)
      if (idx === mid) break
      if (idx > mid) lo = mid + 1
      else hi = mid - 1
    }
    return num(
      t(
        "Câte poziții inspectează căutarea binară pentru valoarea ",
        "How many elements does binary search inspect to find ",
      ) +
        data[idx] +
        "? mid = ⌊(lo + hi) / 2⌋.",
      array(data),
      path.length,
      t("Indicii vizitați sunt ", "Visited indices are ") + path.join(" → ") + ".",
    )
  }
  if (topic === "heap" || topic === "tree") {
    const vals = topic === "heap" ? [21, 15, 18, 3, 7, 10, 9] : [11, 5, 17, 3, 8, 14, 20]
    const data = vals.map((x) => x + a)
    const fig: Diagram = {
      kind: "forest",
      parents: [0, 0, 0, 1, 1, 2, 2],
      names: "abcdefg",
      ranks: [],
      labels: data.map(String),
    }
    if (topic === "heap") {
      const insert = [8, 16, 24][roll(3)] + a
      const result = data.concat(insert)
      let i = 7
      const path = [i]
      while (i > 0 && result[(i - 1) / 2] < insert) {
        const p = (i - 1) / 2
        ;[result[p], result[i]] = [result[i], result[p]]
        i = p
        path.push(i)
      }
      return num(
        t("În acest max-heap inserezi ", "Insert ") +
          insert +
          t(
            ". La ce indice ajunge în vectorul indexat de la 0, în ordinea nivelurilor?",
            " into this max heap. What is its final zero-based index in level order?",
          ),
        fig,
        i,
        t(
          "Îl pui la capăt și îl urci peste părinții mai mici. ",
          "Append and bubble up past smaller parents. ",
        ) +
          path.join(" → ") +
          ".",
        [0, 1, 3, 7],
      )
    }
    const value = [2, 4, 7, 10, 13, 16, 19, 21][roll(8)] + a
    let i = 0
    const path = []
    while (i < 7) {
      path.push(data[i])
      i = 2 * i + (value < data[i] ? 1 : 2)
    }
    return num(
      t("Ce nod va fi părintele lui ", "Which node becomes the parent of ") +
        value +
        t(
          " după inserarea în acest arbore binar de căutare?",
          " when inserted into this binary search tree?",
        ),
      fig,
      path.at(-1)!,
      path.join(" → ") +
        " → " +
        value +
        ". " +
        t("Mai mic la stânga, mai mare la dreapta.", "Smaller on the left, greater on the right."),
      [...data.slice(3), data[0]],
    )
  }
  if (topic === "queue") {
    const vals = [a, a + 3, a + 7, a + 10],
      stack = sel(2),
      z = stack ? vals.slice(0, -1) : vals.slice(1)
    z.push(a + 4)
    return make(
      t(
        "În stânga este primul element introdus. Ce rămâne după ",
        "The leftmost item was inserted first. What remains after ",
      ) +
        (stack ? "pop(), push(" : "dequeue(), enqueue(") +
        (a + 4) +
        ")?",
      array(vals),
      array(z),
      [
        array(vals),
        array(z.slice().reverse()),
        array((stack ? vals.slice(1) : vals.slice(0, -1)).concat(a + 4)),
      ],
      stack
        ? t(
            "Stiva este LIFO. Scoți ultimul element și adaugi la final.",
            "A stack is LIFO. Remove the last item and append.",
          )
        : t(
            "Coada este FIFO. Scoți primul element și adaugi la final.",
            "A queue is FIFO. Remove the first item and append.",
          ),
    )
  }
  if (topic === "ptr") {
    const v = values.inputs[roll(values.inputs.length)] || [a, a + 4, a + 8, a + 12, a + 16],
      k = 1 + roll(v.length - 2)
    return num(
      t(
        "În C, p indică poziția marcată. Ce valoare are *(p + 1) după p[-1] += ",
        "In C, p points to the marked cell. What is *(p + 1) after p[-1] += ",
      ) +
        b +
        "?",
      array(v, k),
      v[k + 1],
      t("Se modifică doar poziția ", "Only this index changes: ") +
        (k - 1) +
        ". *(p + 1) = v[" +
        (k + 1) +
        "] = " +
        v[k + 1] +
        ".",
      [v[k], v[k - 1] + b, v[k + 1] + b],
    )
  }
  if (topic === "calls") {
    const start = n * 2 + 1,
      parts = [start]
    while (parts.at(-1)! > 1) parts.push(Math.floor(parts.at(-1)! / 2))
    const value = parts.reduce((sum, v) => sum + v, 0)
    return num(
      t("Ce valoare returnează apelul ", "What value is returned by ") + "f(" + start + ")?",
      code("int f(int n) {", "    if (n <= 1) return n;", "    return n + f(n / 2);", "}"),
      value,
      t(
        "La fiecare apel înjumătățești argumentul folosind împărțire întreagă. La revenire aduni ",
        "Each call uses integer division by two. During the return phase add ",
      ) +
        parts.join(" + ") +
        " = " +
        value +
        ".",
      [start, start * 2, parts.length],
    )
  }
  if (topic === "js") {
    const data = [a, b, c, n],
      out = data.filter((x) => x >= b).map((x) => x * 2)
    return num(
      t("Ce număr afișează consola?", "What number does the console display?"),
      code(
        "const v = [" + data.join(", ") + "];",
        "console.log(v.filter(x => x >= " + b + ")",
        "  .map(x => x * 2)",
        "  .reduce((s, x) => s + x, 0));",
      ),
      out.reduce((s, x) => s + x, 0),
      t("Filtrezi valorile, apoi le dublezi și aduni ", "Filter, then double and sum ") +
        out.join(" + ") +
        ".",
      [out.length, a + b + c + n, 2 * (a + b + c + n)],
    )
  }
  if (topic === "react") {
    const increment = sel(2) ? b : a
    return num(
      t(
        "După un singur clic, ce valoare afișează butonul la următoarea randare?",
        "After one click, what does the button display on the next render?",
      ),
      code(
        "const [x, setX] = useState(" + a + ");",
        "return <button onClick={() => {",
        "  setX(x + " + b + ");",
        "  setX(x + " + b + ");",
        "  setX(v => v + " + increment + ");",
        "}}>{x}</button>;",
      ),
      a + b + increment,
      t(
        "Primele două apeluri folosesc același x și setează aceeași valoare. Ultimul actualizează valoarea din coadă.",
        "The first two calls set the same value from one snapshot. The final updater uses the queued value.",
      ) +
        " " +
        a +
        " + " +
        b +
        " + " +
        increment +
        ".",
      [a + b, a + 2 * b + increment, a + increment, a],
    )
  }
  if (topic === "code" || topic === "python") {
    const py = topic === "python",
      step = sel(2) + 1
    const add = Array.from({ length: Math.ceil(n / step) }, (_, i) => a + i * step)
    return num(
      t("Ce valoare afișează programul?", "What does the program print?"),
      py
        ? code("s = 0", "for i in range(" + a + ", " + (a + n) + ", " + step + "):", "    s += i", "print(s)")
        : code(
            "int s = 0;",
            "for (int i = " + a + "; i < " + (a + n) + "; i += " + step + ")",
            "    s += i;",
            'printf("%d", s);',
          ),
      add.reduce((v, k) => v + k, 0),
      add.join(" + ") + ". " + t("Limita superioară este exclusă.", "The upper limit is excluded."),
    )
  }
  if (topic === "logic") {
    const x = roll(2),
      y = roll(2),
      z = roll(2),
      op = ["XOR", "AND", "OR"][sel(3)]
    const mid = op === "XOR" ? x ^ y : op === "AND" ? x & y : x | y
    const out = 1 - (mid & z)
    return make(
      t(
        "Care sunt valorile (P, Q) la ieșirile marcate? Ultima poartă este NAND.",
        "What are the marked outputs (P, Q)? The final gate is NAND.",
      ),
      { kind: "circuit", a: x, b: y, c: z, op },
      [mid, out].join(", "),
      [
        [mid, 1 - out],
        [1 - mid, out],
        [1 - mid, 1 - out],
      ].map((x) => x.join(", ")),
      "P = " + x + " " + op + " " + y + " = " + mid + ". Q = ¬(" + mid + " AND " + z + ") = " + out + ".",
    )
  }
  if (topic === "matrix") {
    const e = a + b + c
    return num(
      t("Ce determinant are matricea?", "What is the determinant of this matrix?"),
      table(["", "x₁", "x₂"], ["1", a, b], ["2", c, e]),
      a * e - b * c,
      a + " × " + e + " − " + b + " × " + c + " = " + (a * e - b * c) + ".",
      [a * e + b * c, a + e, b * c - a * e, a * e],
    )
  }
  if (topic === "calculus") {
    const slope = roll(4) + 1,
      y = roll(3) + 1
    return num(
      t(
        "Graficul reprezintă funcția liniară f. Cât este f′(1)?",
        "The plot shows a linear function f. What is f′(1)?",
      ),
      { kind: "plot", slope, y },
      slope,
      "f′(1) = Δy/Δx = (" + (2 * slope + y) + " − " + y + ") / 2 = " + slope + ".",
      [y, y + slope, 2 * slope + y, 0],
    )
  }
  if (topic === "physics") {
    const u = (a + b) * c
    return num(
      t(
        "Două rezistențe în serie sunt legate la o sursă ideală. Ce intensitate are curentul?",
        "Two resistors in series share an ideal voltage source. Find the current.",
      ),
      { kind: "series", u, a, b },
      c,
      "I = U/(R₁ + R₂) = " + u + "/(" + a + " + " + b + ") = " + c + " A.",
      [a + b, u, c + 1],
      " A",
    )
  }
  if (topic === "stats") {
    const total = a + b + c
    return num(
      t(
        "Alegi două bile fără înlocuire. Câte perechi neordonate conțin culori diferite?",
        "Draw two balls without replacement. How many unordered pairs have different colors?",
      ),
      table([t("Roșii", "Red"), t("Verzi", "Green"), t("Albastre", "Blue")], [a, b, c]),
      a * b + a * c + b * c,
      a + " × " + b + " + " + a + " × " + c + " + " + b + " × " + c + ".",
      [total, (total * (total - 1)) / 2, total * (total - 1)],
    )
  }
  if (topic === "sql") {
    const k = sel(2),
      x = k ? b : a
    return num(
      "SELECT SUM(points) FROM scores WHERE team = '" + (k ? "B" : "A") + "' AND points >= " + x + ";",
      table(["team", "points"], ["A", a], ["B", b], ["A", a + c], ["B", b + n], ["A", a - 1], ["B", b - 1]),
      x * 2 + (k ? n : c),
      t("După filtrare însumezi ", "After filtering, add ") + x + " + " + (x + (k ? n : c)) + ".",
      [2, x * 2, x * 2 + (k ? n : c) + x - 1],
    )
  }
  if (topic === "net") {
    const prefix = 24 + roll(6),
      bits = 32 - prefix
    return num(
      t(
        "Câte adrese IPv4 pot primi stațiile din această subrețea?",
        "How many usable IPv4 host addresses does this subnet provide?",
      ),
      table(["IP", "CIDR", "IPv4"], ["192.168." + a + ".0", "/" + prefix, "32 bits"]),
      2 ** bits - 2,
      "2^(" +
        32 +
        " − " +
        prefix +
        ") − 2 = " +
        (2 ** bits - 2) +
        ". " +
        t("Excluzi adresa rețelei și broadcastul.", "Exclude the network and broadcast addresses."),
      [2 ** bits, 2 ** bits - 1, 2 ** (bits - 1)],
    )
  }
  if (topic === "os") {
    return num(
      t(
        "Planificare FCFS fără întreruperi. Câte ms așteaptă P3 înainte să înceapă?",
        "Non-preemptive FCFS. How many ms does P3 wait before it starts?",
      ),
      table(["PID", t("Sosire", "Arrival"), "CPU (ms)"], ["P1", 0, a], ["P2", 1, b], ["P3", 2, c]),
      a + b - 2,
      t("P3 începe la ", "P3 starts at ") + (a + b) + " ms. " + (a + b) + " − 2 = " + (a + b - 2) + " ms.",
      [a + b, a + b + c, a],
    )
  }
  if (topic === "ml") {
    const tp = 10 * a,
      fp = 100 - tp,
      fn = 5 + b
    return num(
      t("Care este precizia predicțiilor pozitive?", "What is the precision of the positive predictions?"),
      table([t("Real", "Actual"), "Pred +", "Pred −"], ["+", tp, fn], ["−", fp, 90]),
      tp,
      "Precision = TP / (TP + FP) = " + tp + "/100.",
      [fp, fn, 90, 25],
      "%",
    )
  }
  if (topic === "binary") {
    const x = 127 + roll(50) + 1,
      bits = x.toString(2).split("").map(Number)
    return num(
      t(
        "Interpretează cei 8 biți în complement față de doi. Ce număr zecimal reprezintă?",
        "Interpret this 8-bit two’s complement word as a decimal integer.",
      ),
      array(bits),
      x - 256,
      x + " − 256 = " + (x - 256) + ".",
      [x, 256 - x, -x, 127 - x],
    )
  }
  if (topic === "oop")
    return num(
      t("Ce întoarce ultimul apel în Java?", "What does the final Java call return?"),
      code(
        "class A { int f(){ return " + a + "; } }",
        "class B extends A {",
        "  int f(){ return super.f() + " + b + "; }",
        "}",
        "A obj = new B();",
        "obj.f();",
      ),
      a + b,
      t("Metoda este aleasă după tipul real B.", "Dispatch selects the runtime type B.") +
        " super.f() + " +
        b +
        " = " +
        (a + b) +
        ".",
      [a, b, a * b],
    )
  if (topic === "web")
    return num(
      t(
        "Ce lățime în pixeli ocupă div-ul, inclusiv bordura?",
        "What is the total div width in pixels, including borders?",
      ),
      code(
        "div {",
        "  box-sizing: content-box;",
        "  width: " + n * 30 + "px;",
        "  padding: " + a + "px;",
        "  border: " + b + "px solid;",
        "}",
      ),
      n * 30 + 2 * (a + b),
      n * 30 + " + 2 × (" + a + " + " + b + ").",
      [n * 30, n * 30 + 2 * a, n * 30 + a + b],
    )
  if (topic === "git")
    return num(
      t(
        "Pornești de pe main. Câte commituri există doar pe feature?",
        "Start on main. How many commits are reachable only from feature?",
      ),
      code(
        "git switch -c feature",
        ...Array.from({ length: b }, (_, i) => 'git commit --allow-empty -m "v' + i + '"'),
        "git switch main",
      ),
      b,
      t(
        "Crearea și schimbarea ramurii nu adaugă commituri. Numeri doar comenzile commit.",
        "Creating and switching branches adds no commits. Count just the commit commands.",
      ),
    )
  if (topic === "api")
    return num(
      t("Câte cereri au primit o eroare de client?", "How many requests returned a client error?"),
      table(["HTTP", "200", "404", "403", "503"], [t("Cereri", "Requests"), a, n, b, c]),
      n + b,
      "4xx → " + n + " + " + b + " = " + (n + b) + ".",
      [a, n, n + b + c],
    )
  if (topic === "linux") {
    const vals = [7, 4 + roll(4), roll(4)]
    const fmt = (v: number) => [4, 2, 1].map((k, i) => (v & k ? "rwx"[i] : "-")).join("")
    return num(
      t(
        "Ce cod octal produce exact aceste permisiuni prin chmod?",
        "Which octal chmod value produces these permissions?",
      ),
      table([t("Proprietar", "Owner"), t("Grup", "Group"), t("Alții", "Others")], vals.map(fmt)),
      Number(vals.join("")),
      "r = 4, w = 2, x = 1. " + vals.join(" · ") + ".",
      [Number(vals.slice().reverse().join("")), 755, 700],
    )
  }
  if (topic === "container")
    return num(
      t(
        "Pe ce port al mașinii gazdă trimiți cereri HTTP către container?",
        "Which host port should receive HTTP requests for this container?",
      ),
      code("docker run -p " + (8000 + a) + ":80 nginx", "GET http://localhost:?/"),
      8000 + a,
      t(
        "În -p gazdă:container, valoarea din stânga este portul gazdei.",
        "The left value of -p host:container is the host port.",
      ),
      [80, 443, 8080],
    )
  if (topic === "checks")
    return num(
      t("Câte teste trec pentru funcția f(x) = 2x + 1?", "How many tests pass for f(x) = 2x + 1?"),
      table(
        ["x", t("Așteptat", "Expected")],
        [a, 2 * a + 1],
        [a + 1, 2 * (a + 1) + sel(2)],
        [a + 2, 2 * (a + 2) + 1],
        [a + 3, 2 * (a + 3)],
      ),
      2 + sel(2),
      t("Rezultatele reale sunt ", "Actual outputs are ") +
        [a, a + 1, a + 2, a + 3].map((x) => 2 * x + 1).join(", ") +
        ".",
      [0, 1, 2, 3, 4],
    )
  if (topic === "threads")
    return num(
      t(
        "Două fire incrementează contorul fără mutex. Ce valoare rămâne după această intercalare?",
        "Two threads increment a counter without locking. What remains after this interleaving?",
      ),
      table(
        ["t", "T1", "T2"],
        ["0", "x = " + a, "—"],
        ["1", "u = x", "—"],
        ["2", "—", "v = x"],
        ["3", "x = u + 1", "—"],
        ["4", "—", "x = v + 1"],
      ),
      a + 1,
      t(
        "Ambele fire citesc aceeași valoare. A doua scriere o suprascrie pe prima.",
        "Both threads read the same value. The second write overwrites the first.",
      ),
      [a, a + 2, 2 * a],
    )
  if (topic === "pipeline")
    return num(
      t(
        "Build rulează primul. Cele două teste rulează simultan, apoi deploy așteaptă ambele. Câte minute durează?",
        "Build runs first. The two tests run in parallel, then deploy waits for both. How many minutes in total?",
      ),
      table(["Build", "Test A", "Test B", "Deploy"], [c, a, b, n]),
      c + Math.max(a, b) + n,
      c + " + max(" + a + ", " + b + ") + " + n + ".",
      [a + b + c + n, c + n, a + b],
    )
  if (topic === "cyber")
    return num(
      t(
        "Un utilizator are rolurile A și B. Câte permisiuni distincte primește prin reuniune?",
        "A user has roles A and B. How many distinct permissions are granted by their union?",
      ),
      table(["Role", "Read", "Write", "Export", "Delete"], ["A", 1, 1, 0, 0], ["B", 1, 0, 1, sel(2)]),
      3 + sel(2),
      t(
        "Aplici SAU pe coloane. Citirea se numără o singură dată.",
        "Use column-wise OR. Read is counted only once.",
      ),
      [1, 2, 3, 4, 0],
    )
  if (topic === "economics")
    return num(
      t(
        "Câte unități trebuie vândute pentru a atinge pragul de rentabilitate?",
        "How many units must be sold to break even?",
      ),
      table(
        [t("Cost fix", "Fixed"), t("Preț unitar", "Unit price"), t("Cost unitar", "Unit cost")],
        [n * a, a + b, b],
      ),
      n,
      n * a + " / (" + (a + b) + " − " + b + ") = " + n + ".",
    )
  if (topic === "concepts" && defs.length >= 2) {
    const one = defs[variant % defs.length]
    const others = mix(
      defs.filter((x) => x.term !== one.term),
      roll,
    )
    const terms = [one, ...others.slice(0, 3)]
    if (terms.length >= 4)
      return make(
        t(
          "Ce concept completează schema din material?",
          "Which concept completes the diagram from the material?",
        ),
        { kind: "map", center: "?", labels: [one.definition] },
        one.term,
        terms.slice(1).map((x) => x.term),
        one.term + " — " + one.definition,
      )
    const other = others[0]
    return make(
      t(
        "Care este asocierea corectă pentru ambele enunțuri?",
        "Which mapping is correct for both statements?",
      ),
      { kind: "map", center: "A · B", labels: [one.definition, other.definition] },
      "A = " + one.term + " · B = " + other.term,
      ["A = " + other.term + " · B = " + one.term, "A = B = " + one.term, "A = B = " + other.term],
      one.term + " — " + one.definition + "\n" + other.term + " — " + other.definition,
    )
  }
  throw Error("No suitable material")
}
export function generateExam(
  topics: string[],
  seed: number,
  count: number,
  ro: boolean,
  defs: Definition[] = [],
  body = "",
) {
  const values = courseValues(body)
  const random = rng(seed),
    result: Problem[] = []
  const used = new Set<string>(),
    cycles: Record<string, number> = {}
  for (let round = 0; round < count * 4 && result.length < count && topics.length; round++) {
    for (const key of round === 0 && topics[0] === "prim" && topics[1] === "kruskal"
      ? [...topics.slice(0, 4), ...mix(topics.slice(4), random)]
      : mix(topics, random)) {
      const occurrence = cycles[key] || 0
      cycles[key] = occurrence + 1
      if (key === "concepts" && occurrence >= defs.length) continue
      const item = problem(key, random(10000000), ro, occurrence + (seed % 12), defs, values)
      const sig = JSON.stringify([item.prompt, item.picture])
      if (!used.has(sig)) {
        used.add(sig)
        result.push(item)
      }
      if (result.length >= count) break
    }
  }
  return result
}
