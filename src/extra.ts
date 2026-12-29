import type { Diagram, Option, Problem } from "./visual"
export type Drawing = {
  kind: "drawing"
  style:
    | "blocks"
    | "bars"
    | "wave"
    | "flow"
    | "pair"
    | "loop"
    | "bst"
    | "matrix"
    | "dag"
    | "petri"
    | "timing"
    | "arm"
    | "lever"
    | "neur"
    | "rc"
  labels: string[]
  values: number[]
  title: string
}
type Item = { prompt: string; picture: Diagram; answer: Option; wrong: Option[]; why: string }
type Factory = (a: number, b: number, c: number, d: number, r: (n: number) => number, v: number) => Item
export const extra: Record<string, { title: string; create: Factory }> = {}
const reg = (id: string, title: string, create: Factory) => {
  extra[id] = { title, create }
}
const draw = (style: Drawing["style"], title: string, labels: string[], values: number[] = []): Drawing => ({
  kind: "drawing",
  style,
  title,
  labels,
  values,
})
const table = (...rows: (number | string)[][]): Diagram => ({
  kind: "table",
  rows: rows.map((r) => r.map(String)),
})
const arr = (values: number[]): Diagram => ({ kind: "array", values })
const code = (...lines: string[]): Diagram => ({ kind: "code", lines })
const blocks = (title: string, ...labels: string[]) => draw("blocks", title, labels)
const bars = (title: string, values: number[], labels?: string[]) =>
  draw("bars", title, labels || values.map((_, i) => "x" + i), values)
const wave = (title: string, values: number[]) =>
  draw(
    "wave",
    title,
    values.map((_, i) => String(i)),
    values,
  )
const grid = (title: string, values: number[]) => draw("matrix", title, [], values)
const fmt = (n: number) => String(+n.toFixed(5)).replace(".", ",")
function answer(prompt: string, picture: Diagram, right: Option, wrong: Option[], why: string): Item {
  return { prompt, picture, answer: right, wrong, why }
}
function num(prompt: string, picture: Diagram, x: number, why: string, decoys: number[] = [], unit = "") {
  const show = (v: number) => fmt(v) + (unit ? " " + unit : "")
  const delta = Math.abs(x) % 1 ? 0.1 : 1
  const bad = Array.from(
    new Set(
      [...decoys, x + delta, x - delta, x + 2 * delta, x + 3 * delta, x + 4 * delta]
        .filter(Number.isFinite)
        .map(show),
    ),
  ).filter((y) => y !== show(x))
  return answer(prompt, picture, show(x), bad.slice(0, 3), why + "  ⇒  " + show(x))
}
export function generateExtra(id: string, seed: number, v: number): Problem {
  const r = (max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * max)
  }
  const item = extra[id].create(3 + r(10), 2 + r(6), 1 + r(5), 1 + r(4), r, v)
  const options = [item.answer, ...item.wrong]
  for (let i = 3; i > 0; i--) {
    const j = r(i + 1)
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return {
    topic: id,
    prompt: item.prompt,
    picture: item.picture,
    choices: options,
    correct: options.indexOf(item.answer),
    why: item.why,
  }
}
// Algorithm traces. The solutions below are computed from the same data displayed in the diagrams.
reg("hash", "Dispersie · sondare liniară", (a, b, c, d, r) => {
  const size = 7 + r(4),
    h = r(size),
    cells = Array(size).fill("·"),
    keys = [a * size + h, (a + b) * size + h, (a + b + c) * size + h],
    trail = []
  for (const k of keys) {
    let i = k % size
    while (cells[i] !== "·") i = (i + 1) % size
    cells[i] = String(k)
  }
  const x = (a + b + c + d) * size + h
  let i = h
  while (cells[i] !== "·") {
    trail.push(i)
    i = (i + 1) % size
  }
  return num(
    "Unde inserezi cheia " + x + " folosind h(k) = k mod " + size + " și sondare liniară circulară?",
    table(
      Array.from({ length: size }, (_, i) => i),
      cells,
    ),
    i,
    "Pornești de la restul " + h + " și avansezi câte o celulă. Traseu " + [...trail, i].join(" → "),
    trail,
  )
})
reg("hash2", "Dispersie dublă", (a, b, c, d, r) => {
  const k = a * 11 + b,
    step = 1 + (k % 10),
    seq = Array.from({ length: 5 }, (_, i) => (b + i * step) % 11)
  const taken = seq.slice(0, 2 + (d % 2))
  return num(
    "Care e prima poziție liberă pentru cheia " +
      k +
      "? h₁ = k mod 11, h₂ = 1 + k mod 10. Aplică (h₁ + i·h₂) mod 11, i ≥ 0.",
    table(
      Array.from({ length: 11 }, (_, i) => i),
      Array.from({ length: 11 }, (_, i) => (taken.includes(i) ? "×" : "·")),
    ),
    seq[taken.length],
    "× înseamnă ocupat. Pasul este " + step + ". Verifici " + seq.slice(0, taken.length + 1).join(" → "),
    seq,
  )
})
reg("order", "Selecție și ordine statistice", (a, b, c, d, r) => {
  const data = [a + 2, a + 5, a, a + 17, a + 8, a + 11, a + 1],
    k = 2 + r(5)
  for (let i = 6; i > 0; i--) {
    const j = r(i + 1)
    ;[data[i], data[j]] = [data[j], data[i]]
  }
  const sorted = data.slice().sort((x, y) => x - y)
  return num(
    "Ce valoare are statistica de ordine k = " + k + "? Rangurile încep la 1.",
    arr(data),
    sorted[k - 1],
    "Sunt " + (k - 1) + " valori mai mici în șirul ordonat " + sorted.join(" < "),
    [sorted[k], sorted[k - 2], data[k - 1], k, sorted[6]],
  )
})
reg("pivot", "Quicksort · partiționare", (a, b, c, d, r) => {
  const data = [a + 14, a + 2, a + 6, a, a + 8, a + 11, a + 1],
    pivot = 1 + r(5)
  ;[data[6], data[pivot]] = [data[pivot], data[6]]
  const z = data.slice(),
    p = z[6]
  let i = 0
  for (let j = 0; j < 6; j++)
    if (z[j] < p) {
      ;[z[i], z[j]] = [z[j], z[i]]
      i++
    }
  ;[z[i], z[6]] = [z[6], z[i]]
  const bad = [0, 2, 4].map((k) => {
    const t = z.slice()
    ;[t[k], t[k + 1]] = [t[k + 1], t[k]]
    return arr(t)
  })
  return answer(
    "Cum arată vectorul după partiționarea Lomuto? Folosește ultimul element ca pivot și parcurge de la stânga la dreapta.",
    arr(data),
    arr(z),
    bad,
    "Muți valorile sub " +
      p +
      " spre stânga în ordinea întâlnirii. Schimbi pivotul cu valoarea de la indicele " +
      i +
      ".",
  )
})
reg("merge", "Interclasare", (a, b, c) => {
  const left = [a, a + b + 1, a + b + 4, a + b + c + 8],
    right = [a + 1, a + b, a + b + 2, a + b + c + 3, a + b + c + 10]
  if (c % 2) left[3] += 7
  let i = 0,
    j = 0
  const path: number[] = []
  while (i < left.length && j < right.length) path.push(left[i] < right[j] ? left[i++] : right[j++])
  return num(
    "Câte comparații între chei face interclasarea până la epuizarea unuia dintre șiruri?",
    table(["A", ...left, "–"], ["B", ...right]),
    path.length,
    "La fiecare comparație extragi o valoare. Ordinea extragerilor este " +
      path.join(", ") +
      ". Restul se copiază direct.",
    [9, 7, 6, 8, 5],
  )
})
reg("count", "Counting sort", (a, b, c, d, r) => {
  const freq = [c, d, b, a, 1 + r(4)],
    k = 1 + r(3),
    sum = freq.slice(0, k + 1).reduce((x, y) => x + y)
  return num(
    "În Counting Sort, după cumularea frecvențelor, cât este C[" + k + "]?",
    bars("Frecvență pe cheie", freq, ["0", "1", "2", "3", "4"]),
    sum,
    "Numeri toate elementele cu cheia ≤ " + k + ". " + freq.slice(0, k + 1).join(" + "),
    [sum - freq[k], freq[k], sum + freq[k + 1]],
  )
})
reg("dp", "Rucsac 0/1", (a, b, c, d) => {
  const w = [2, 3, 4, 5],
    val = [a, b + 3, c + 6, d + 8],
    cap = 5 + d
  let best = 0,
    chosen: number[] = []
  for (let mask = 1; mask < 16; mask++) {
    const indices = w.map((_, i) => i).filter((i) => (mask >> i) & 1)
    const wt = indices.reduce((s, i) => s + w[i], 0),
      v = indices.reduce((s, i) => s + val[i], 0)
    if (wt <= cap && v > best) {
      best = v
      chosen = indices
    }
  }
  return num(
    "Ce valoare maximă poți pune într-un rucsac de capacitate " +
      cap +
      "? Fiecare obiect poate fi folosit o singură dată.",
    table(["Obiect", "A", "B", "C", "D"], ["Greutate", ...w], ["Valoare", ...val]),
    best,
    "Pentru fiecare obiect compari excluderea cu includerea lui în capacitatea rămasă. O soluție optimă este " +
      chosen.map((i) => "ABCD"[i]).join(" + ") +
      " cu valoarea " +
      chosen.map((i) => val[i]).join(" + "),
    [Math.max(...val), a + b + 3, c + d + 14, val.reduce((x, y) => x + y)],
  )
})
reg("lcs", "Subșir comun maxim", (a, b, c, d, r) => {
  const seq = () => Array.from({ length: 6 }, () => "ACGT"[r(4)]).join("")
  const x = seq(),
    y = seq(),
    z = Array.from({ length: 7 }, () => Array(7).fill(""))
  for (let i = 1; i <= 6; i++)
    for (let j = 1; j <= 6; j++)
      z[i][j] =
        x[i - 1] === y[j - 1]
          ? z[i - 1][j - 1] + x[i - 1]
          : z[i - 1][j].length > z[i][j - 1].length
            ? z[i - 1][j]
            : z[i][j - 1]
  return num(
    "Care este lungimea celui mai lung subșir comun? Poți omite caractere, păstrând ordinea.",
    table(["Șir", 1, 2, 3, 4, 5, 6], ["X", ...x.split("")], ["Y", ...y.split("")]),
    z[6][6].length,
    "La egalitate de caractere adaugi 1 pe diagonală. Altfel iei maximul dintre sus și stânga. Un subșir optim este " +
      (z[6][6] || "∅"),
    [2, 3, 4, 5, 1],
  )
})
reg("greedy", "Selecția activităților", (a, b, c, d, r) => {
  const items = Array.from({ length: 6 }, (_, i) => [i * 2 + 1, i * 2 + 3 + r(6), i])
  const selected = []
  let end = 0
  for (const [x, y, i] of [...items].sort((a, b) => a[1] - b[1]))
    if (x >= end) {
      selected.push("ABCDEF"[i])
      end = y
    }
  return num(
    "Câte activități compatibile poți alege cel mult? Intervalele sunt [început, sfârșit).",
    table(
      ["ID", "A", "B", "C", "D", "E", "F"],
      ["Început", ...items.map((t) => t[0])],
      ["Sfârșit", ...items.map((t) => t[1])],
    ),
    selected.length,
    "Alegi activitatea compatibilă care se termină prima. O selecție optimă este " + selected.join(" → "),
    [2, 3, 4, 5, 6],
  )
})
reg("amort", "Analiză amortizată", (a, b, c, d, r) => {
  const cap = 2 ** (1 + d),
    n = cap + 1 + r(cap)
  return num(
    "Câte elemente sunt copiate în total la redimensionări după " +
      n +
      " inserări? Vectorul începe gol cu capacitatea 1. Dublezi capacitatea doar înainte de o inserare fără loc.",
    blocks("Capacități", "1 → 2", "2 → 4", "…", String(2 * cap)),
    2 * cap - 1,
    "La fiecare dublare copiezi vechea capacitate. Suma geometrică 1 + 2 + … + " +
      cap +
      " este " +
      2 * cap +
      " − 1",
    [n, cap, 2 * cap, n + cap],
  )
})
reg("growth", "Recurențe și niveluri", (a, b, c, d) => {
  const n = 2 ** (b + 1)
  return num(
    "La ce adâncime sunt frunzele arborelui de recursie, dacă rădăcina are adâncimea 0? T(1) este cazul de bază.",
    blocks("T(n) = 2T(n/2) + n", "n = " + n, "n/2 = " + n / 2, "…", "1"),
    b + 1,
    "Împarți la doi până obții 1. Deoarece " + n + " = 2^" + (b + 1) + ", adâncimea este log₂ n.",
    [b, b + 2, n / 2, n],
  )
})
reg("maxflow", "Flux maxim și tăietură minimă", (a, b, c, d, r) => {
  const p = a,
    q = b + 1,
    h = c + 1,
    u = d + 2,
    v = 3 + r(8)
  const cuts = [p + q, q + h + u, p + v, u + v],
    m = Math.min(...cuts)
  return num(
    "Determină fluxul maxim de la s la t. Etichetele arată capacitățile arcelor orientate.",
    draw("flow", "Capacități", ["s", "a", "b", "t"], [p, q, h, u, v]),
    m,
    "Grupurile posibile care îl conțin pe s, fără t, sunt {s}, {s,a}, {s,b}, {s,a,b}. Capacitățile tăieturilor sunt " +
      cuts.join(", ") +
      ". Fluxul maxim este minimul lor.",
    [...cuts, m + 1, m - 1],
  )
})
reg("match", "Cuplaj bipartit", (a, b, c, d, r) => {
  const rows = [0, 1, 2, 3].map(() => Array.from({ length: 4 }, () => Number(r(10) < 4)))
  let best: string[] = []
  function visit(i: number, mask: number, chosen: string[]) {
    if (i === 4) {
      if (chosen.length > best.length) best = chosen
      return
    }
    visit(i + 1, mask, chosen)
    rows[i].forEach((on, j) => {
      if (on && !(mask & (1 << j))) visit(i + 1, mask | (1 << j), [...chosen, "ABCD"[i] + "–" + (j + 1)])
    })
  }
  visit(0, 0, [])
  return num(
    "Ce cardinalitate are un cuplaj maxim? Fiecare vârf poate participa la cel mult o muchie.",
    draw("pair", "Graf bipartit", ["A", "B", "C", "D", "1", "2", "3", "4"], rows.flat()),
    best.length,
    "Compari pentru fiecare vârf opțiunea de a-l sări cu legarea de un vecin liber. Cuplaj maxim găsit " +
      (best.join(", ") || "∅"),
    [4, 3, 2, 1, 0],
  )
})
reg("avl", "Arbori AVL", (a, b, c, d, r) => {
  const k = r(4),
    xs = [
      [3, 2, 1],
      [1, 2, 3],
      [3, 1, 2],
      [1, 3, 2],
    ][k].map((x) => x * a + b)
  const ops = ["Dreapta", "Stânga", "Stânga–dreapta", "Dreapta–stânga"]
  return answer(
    "Într-un AVL inițial gol, inserezi cheile în ordinea indicată. Ce rotație reechilibrează arborele?",
    blocks("Inserări succesive", ...xs.map(String)),
    ops[k],
    ops.filter((_, i) => i !== k),
    "Dezechilibru " +
      ["LL", "RR", "LR", "RL"][k] +
      ". Noua rădăcină trebuie să fie cheia mediană " +
      (2 * a + b) +
      ".",
  )
})
reg("list", "Liste înlănțuite", (a, b, c, d) => {
  const v = [a, a + b, a + b + c, a + b + c + d]
  return num(
    "p indică primul nod. După p->next = p->next->next, ce valoare are p->next->data?",
    blocks("p → listă simplă", ...v.map(String)),
    v[2],
    "Atribuirea sare peste al doilea nod. Al treilea devine succesorul lui p.",
    v,
  )
})
reg("recurrence", "Șiruri și recurențe", (a, b, c) =>
  num(
    "Care este x₄ dacă xₖ = xₖ₋₁ + xₖ₋₂?",
    blocks("Recurență", "x₀ = " + a, "x₁ = " + b, "x₂ = ?", "x₃ = ?", "x₄ = ?"),
    2 * a + 3 * b,
    "Calculezi termenii pe rând. x₂ = " +
      (a + b) +
      ", x₃ = " +
      (a + 2 * b) +
      ", apoi aduni ultimii doi termeni.",
    [a + b, a + 2 * b, 2 * a + b],
  ),
)
// Computational questions use integer or exact terminating-decimal data.
type Recipe = (
  a: number,
  b: number,
  c: number,
  d: number,
  r: (n: number) => number,
  v: number,
) => [string, Diagram, number, string, number[]?, string?]
const calc = (key: string, name: string, f: Recipe) => reg(key, name, (...args) => num(...f(...args)))
const row = (labels: string, ...data: (number | string)[]) => table(labels.split("|"), data)
const loop = (p: number, k: number, h: number) =>
  draw("loop", "Reacție negativă", ["r = " + p, "K = " + k, "G = " + h, "y"], [])
calc("der", "Derivata unei compuneri", (a, b, c) => [
  "Cât este f′(" + c + ")?",
  blocks("f(x) = (" + a + "x + " + b + ")²", "x", "× " + a, "+ " + b, "pătrat"),
  2 * a * (a * c + b),
  "Regula lanțului dă 2(" + a + "x + " + b + ") · " + a + ". Înlocuiești x cu " + c + ".",
  [(a * c + b) ** 2, 2 * (a * c + b), 2 * a * c],
])
calc("limit", "Limite", (a, b) => [
  "Care este limita funcției când x tinde la " + a + "?",
  blocks("x ≠ " + a, "x² − " + a * a, "÷ (x − " + a + ")", "× " + b),
  2 * a * b,
  "Descompui diferența de pătrate și simplifici. Rămâne " + b + "(x + " + a + ").",
  [a * b, 2 * a, 0],
])
calc("series", "Serii geometrice", (a, b, c) => [
  "Cât este suma seriei geometrice infinite?",
  blocks("Rația q = 1/2", String(4 * a), String(2 * a), String(a), "…"),
  8 * a,
  "Pentru |q| < 1 suma este primul termen împărțit la 1 − q.",
  [7 * a, 4 * a, 2 * a],
])
calc("integ", "Integrale definite", (a, b, c) => [
  "Care este aria sub funcția f(x) = " + a + "x + " + b + " pe [0, 2]?",
  wave("f(x), pasul 1", [b, a + b, 2 * a + b]),
  2 * a + 2 * b,
  "Aria trapezului este (f(0) + f(2)) · 2/2.",
  [a + b, 2 * a + b, 4 * a + 2 * b],
])
calc("ode", "Ecuații diferențiale", (a, b, c) => [
  "Dacă y′ = " + b + "x și y(0) = " + a + ", cât este y(2)?",
  blocks("Condiție inițială", "y(0) = " + a, "∫ " + b + "x dx", "y(2)"),
  a + 2 * b,
  "Integrând obții y(x) = " + b + "x²/2 + " + a + ".",
  [2 * b, a + 4 * b, a + b],
])
calc("dot", "Produs scalar", (a, b, c, d) => [
  "Ce produs scalar au vectorii u și v?",
  table(["", "x", "y"], ["u", a, -b], ["v", c, d]),
  a * c - b * d,
  "Înmulțești componentele corespunzătoare și aduni. " + a + "·" + c + " − " + b + "·" + d,
  [a * c + b * d, b * c - a * d, a * c],
])
calc("eigen", "Valori proprii", (a, b, c) => [
  "Care este valoarea proprie maximă a acestei matrice triunghiulare?",
  grid("M", [a, 2 * a + b, 1, 0, a + c, b, 0, 0, -b]),
  a + c,
  "La o matrice triunghiulară valorile proprii sunt cele de pe diagonală.",
  [a, 2 * a + b, -b],
])
calc("rank", "Rang și nulitate", (a, b, c, d) => [
  "Ce dimensiune are nucleul aplicației liniare reprezentate de această matrice?",
  grid("A", [a, b, c, 0, b, d, 2 * a, 2 * b, 2 * c]),
  1,
  "Linia 3 este dublul primei, iar primele două sunt independente. Dimensiunea nucleului este 3 − 2.",
  [0, 2, 3],
])
calc("comb", "Combinări", (a, b) => [
  "În câte moduri alegi 2 elemente distincte, fără ordine?",
  arr(Array.from({ length: a + 2 }, (_, i) => b + i)),
  ((a + 2) * (a + 1)) / 2,
  "Există " +
    (a + 2) +
    " alegeri pentru primul și " +
    (a + 1) +
    " pentru al doilea. Împarți la 2 pentru că ordinea nu contează.",
  [(a + 2) ** 2, (a + 1) * (a + 2), a + 2],
])
calc("mean", "Medie ponderată", (a, b, c) => [
  "Care este media valorilor din eșantion?",
  bars("Frecvențe", [2, 3, 5], [a + "", a + b + "", a + b + c + ""]),
  a + 0.8 * b + 0.5 * c,
  "Înmulțești fiecare valoare cu frecvența sa, aduni și împarți la 10.",
  [a + b, a + b + c, a],
])
calc("bayes", "Probabilitate condiționată", (a, b, c, d) => [
  "Dacă se observă B, care este probabilitatea lui A în procente?",
  table(["", "B", "¬B"], ["A", a, b], ["¬A", 20 - a, c]),
  5 * a,
  "Pe coloana B sunt 20 de cazuri, dintre care " + a + " aparțin lui A. Calculezi 100 · " + a + "/20.",
  [100 - 5 * a, a, 5 * b],
  "%",
])
calc("complex", "Numere complexe", (a, b) => [
  "Cât este |z|²?",
  row("Re z|Im z", a, -b),
  a * a + b * b,
  "Produsul z·conjugat(z) este suma pătratelor componentelor.",
  [a * a - b * b, a + b, 2 * a * b],
])
calc("fourier", "Frecvențe discrete", (a, b, c) => [
  "La ce frecvență corespunde bin-ul pozitiv k = " + b + " al DFT?",
  row("N|fₛ|k", 32, 32 * a + " Hz", b),
  a * b,
  "Rezoluția în frecvență este fₛ/N = " + a + " Hz. O înmulțești cu indicele bin-ului.",
  [a, 32 * a, 32 * b],
  "Hz",
])
calc("newton", "Metoda Newton", (a, b, c) => [
  "Care este x₁ pentru f(x) = x² − " + (a * a + 2 * a * b) + "?",
  blocks("Newton–Raphson", "x₀ = " + a, "f′(x) = 2x", "x₁ = ?"),
  a + b,
  "x₁ = x₀ − f(x₀)/f′(x₀) = " + a + " − (" + -2 * a * b + ")/" + 2 * a,
  [a - b, a + 2 * b, b],
])
calc("euler", "Integrare Euler", (a, b, c, d) => [
  "Calculează y₁ prin Euler explicit pentru y′ = " + b + "y.",
  row("y₀|h|t₀", a, "0,1", 0),
  a + 0.1 * a * b,
  "Aplici y₁ = y₀ + h·f(t₀,y₀) = " + a + " + 0,1·" + b + "·" + a,
  [a * b, a + 0.1 * b, 0.1 * a * b],
])
calc("trap", "Regula trapezelor", (a, b, c) => [
  "Aproximează integrala pe [0, 2] cu două trapeze.",
  wave("f(x) · pas 1", [a, b, c]),
  (a + 2 * b + c) / 2,
  "Pasul este 1. Valorile de la capete au ponderea 1/2 fiecare, iar cea din interior ponderea 1.",
  [a + b + c, (a + b + c) / 2, b],
])
calc("grad", "Gradient și optimizare", (a, b, c) => [
  "Aplică un singur pas de coborâre pe gradient. Ce valoare obții?",
  blocks("f(x) = (x − " + a + ")²", "x₀ = " + (a + 2 * b), "η = 0,25", "x₁"),
  a + b,
  "Gradientul în x₀ este 2(x₀ − " + a + ") = " + 4 * b + ". Scazi un sfert din gradient din x₀.",
  [a, a + 3 * b, a + 2 * b],
])
calc("cost", "Optimizare discretă", (a, b, c, d) => {
  const costs = [a + 2 * c, 2 * b + c, b + 2 * d, 2 * a + d]
  return [
    "Care este costul minim dacă obiectivul este x + 2y?",
    table(["Soluție", "x", "y"], ["A", a, c], ["B", c, b], ["C", b, d], ["D", d, a]),
    Math.min(...costs),
    "Valorile obiectivului în A, B, C, D sunt " + costs.join(", ") + ". Alegi minimul.",
    costs,
  ]
})
calc("force", "Dinamica mișcării", (a, b, c) => [
  "Care este modulul forței rezultante?",
  wave("Viteză (m/s) · timp (s) · m = " + a + " kg", [c, c + b, c + 2 * b, c + 3 * b]),
  a * b,
  "Panta graficului v(t) este accelerația " + b + " m/s². Aplici F = ma.",
  [a, b, a * (c + b)],
  "N",
])
calc("spring", "Oscilații armonice", (a, b) => [
  "Care este pulsația proprie a oscilatorului ideal?",
  blocks("Masă – resort", "k = " + a * b * b + " N/m", "m = " + a + " kg"),
  b,
  "ω₀ = √(k/m) = √" + b * b,
  [b * b, a * b, 2 * b],
  "rad/s",
])
calc("lever", "Momente și echilibru", (a, b, c) => [
  "Ce forță verticală în jos la dreapta echilibrează bara de masă neglijabilă?",
  draw("lever", "Bară în echilibru", [b * c + " N", a + " m", b + " m", "F = ?"]),
  a * c,
  "Momentele se echilibrează. F dreapta = " + b * c + " · " + a + " / " + b,
  [b * c, a * b, a * b * c],
  "N",
])
calc("moles", "Cantitate de substanță", (a, b, c) => [
  "Câți moli de apă sunt în probă? Folosește masa molară din tabel.",
  row("Substanță|m|M", "H₂O", 18 * a + " g", "18 g/mol"),
  a,
  "Împarți masa probei la masa molară.",
  [18 * a, 18, a * 2],
  "mol",
])
calc("dilute", "Diluții", (a, b) => [
  "Cât este concentrația finală după diluare?",
  blocks("Cantitate de solut constantă", a + " mol/L", "V₁ = " + b + " L", "V₂ = " + 2 * b + " L"),
  a / 2,
  "Din c₁V₁ = c₂V₂ rezultă că dublarea volumului înjumătățește concentrația.",
  [a, 2 * a, b],
  "mol/L",
])
calc("div", "Divizor rezistiv", (a, b, c) => [
  "Care este căderea de tensiune pe R₂?",
  { kind: "series", u: (a + b) * c, a, b, askVoltage: true },
  b * c,
  "Curentul prin circuit este U/(R₁ + R₂) = " + c + " A. Înmulțești cu R₂.",
  [a * c, (a + b) * c, c],
  "V",
])
calc("parallelR", "Rezistențe în paralel", (a, b) => [
  "Care este rezistența echivalentă între A și B?",
  table(["Ramură", "Între", "R"], ["I", "A ↔ B", 3 * a + " Ω"], ["II", "A ↔ B", 6 * a + " Ω"]),
  2 * a,
  "În paralel, Rₑ = R₁R₂/(R₁+R₂) = 18·" + a + "²/(9·" + a + ").",
  [9 * a, 3 * a, 6 * a],
  "Ω",
])
calc("rc", "Constanta RC", (a, b) => [
  "Calculează constanta de timp a circuitului RC.",
  draw("rc", "Treaptă de tensiune", ["R = " + a + " kΩ", "C = " + b + " μF"]),
  a * b,
  "τ = RC. Produsul kΩ · μF se exprimă direct în ms.",
  [a + b, 10 * a * b, a * b * 1000],
  "ms",
])
calc("opamp", "Amplificator operațional", (a, b, c) => [
  "Care este tensiunea de ieșire în regim liniar ideal?",
  row("Configurație|Rin|Rf|Uin", "inversor", a + " kΩ", a * b + " kΩ", c + " mV"),
  -b * c,
  "Câștigul este −Rf/Rin = −" + b + ". Înmulțești cu " + c + " mV.",
  [b * c, (b + 1) * c, -(b + 1) * c],
  "mV",
])
calc("adc", "Cuantizare ADC", (a, b, c, d) => {
  const n = 5 + b,
    k = a + c
  return [
    "Ce cod zecimal furnizează convertorul ideal unipolar cu trunchiere?",
    blocks("ADC · " + n + " biți", "Vin = " + k * d + " mV", "Vref = " + 2 ** n * d + " mV", "Cod ?"),
    k,
    "Pasul Vref/2ⁿ este " + d + " mV. Împarți Vin la pas și păstrezi partea întreagă.",
    [k * d, k - 1, 2 ** n - k],
  ]
})
calc("sensorGain", "Calibrare liniară", (a, b, c) => [
  "Ce valoare măsoară senzorul la ieșirea de " + (a + b * c) + " mV? Caracteristica este liniară.",
  table(["Intrare (mm)", "Ieșire (mV)"], [0, a], [10, a + 10 * b]),
  c,
  "Scazi offsetul " + a + " mV și împarți la sensibilitatea " + b + " mV/mm.",
  [b * c, c + 1, a + b * c],
  "mm",
])
calc("pwm", "Modulare PWM", (a, b, c) => [
  "Calculează tensiunea medie a semnalului dreptunghiular periodic.",
  row("Nivel înalt|Nivel jos|t ON|T", a + " V", "0 V", b + " ms", "10 ms"),
  (a * b) / 10,
  "Factorul de umplere este " + b + "/10. Îl înmulțești cu amplitudinea.",
  [a, (a * (10 - b)) / 10, b],
  "V",
])
calc("buck", "Convertor coborâtor", (a, b, c) => [
  "Ce valoare medie are tensiunea la ieșirea unui buck ideal în conducție continuă?",
  blocks("Regim staționar", a * 10 + " V", "D = " + b * 10 + " %", "Uo"),
  a * b,
  "Bilanțul volt-secundelor pe bobină dă Uo = D·Uin.",
  [10 * a, a * (10 - b), b],
  "V",
])
calc("motorSpeed", "Mașini electrice", (a, b, c) => [
  "Care este turația sincronă a câmpului magnetic?",
  row("Frecvență|Perechi de poli", b * 10 + " Hz", c),
  (600 * b) / c,
  "Cu p perechi de poli, turația în rotații pe minut este 60·f/p.",
  [(1200 * b) / c, 600 * b, (60 * b) / c],
  "rpm",
])
calc("fluid", "Acționare hidraulică", (a, b, c) => [
  "Care este forța la pistonul ideal, neglijând frecarea?",
  blocks("Cilindru hidraulic", "Δp = " + a + " bar", "A = " + b + " cm²", "F = ?"),
  10 * a * b,
  "F = Δp · A. Un bar înseamnă 10⁵ Pa, iar 1 cm² = 10⁻⁴ m².",
  [a * b, 100 * a * b, 10 * (a + b)],
  "N",
])
calc("sample", "Eșantionare", (a, b) => [
  "Care este frecvența Nyquist a sistemului de achiziție?",
  blocks("Conversie analog–digital", "Semnal", "fₛ = " + 2 * a + " kHz", "x[n]"),
  a,
  "Limita de frecvență este jumătate din frecvența de eșantionare.",
  [2 * a, 4 * a, a / 2],
  "kHz",
])
calc("conv", "Convoluție discretă", (a, b, c, d) => [
  "Care este eșantionul y[2] pentru convoluția liniară x ∗ h? Indicii încep cu 0.",
  table(["n", 0, 1, 2], ["x", a, b, c], ["h", 1, d, 0]),
  b * d + c,
  "y[2] = x[0]h[2] + x[1]h[1] + x[2]h[0] = 0 + " + b + "·" + d + " + " + c,
  [a + b * d, a * d + b, c * d],
])
calc("energy", "Energia semnalului", (a, b, c) => [
  "Calculează energia secvenței discrete, nulă în rest.",
  wave("x[n]", [a, -b, 0, c]),
  a * a + b * b + c * c,
  "Aduni pătratele modulelor eșantioanelor. " + a + "² + " + b + "² + " + c + "²",
  [a + b + c, a - b + c, a * a - b * b + c * c],
])
calc("ctrl", "Reacție unitară", (a, b, c) => {
  const p = (1 + a * b) * c
  return [
    "Care este eroarea staționară pentru blocurile statice din schemă? Eroarea este e = r − y.",
    loop(p, b, a),
    c,
    "y = K·G·e. Rezultă e = r/(1 + K·G) = " + p + "/" + (1 + a * b),
    [p - c, p, c * a * b + 1],
  ]
})
calc("gain", "Câștig de regim permanent", (a, b, c) => [
  "Sistemul este stabil și intrarea este o treaptă de amplitudine " + c + ". Cât este y(∞)?",
  blocks("Funcție de transfer", "u(t)", "G(s) = " + a * b + "/(s + " + b + ")", "y(t)"),
  a * c,
  "În regim permanent înmulțești amplitudinea cu G(0) = " + a + ".",
  [a * b * c, a, b * c],
])
calc("state", "Model în spațiul stărilor", (a, b, c, d) => [
  "Pentru x[k+1] = Ax[k] + Bu[k], cât este prima componentă a lui x[k+1]?",
  table(["A₁", "A₂", "B", "x[k]"], [1, b, d, a], [0, 1, 0, c], ["u[k]", 2, "", ""]),
  a + b * c + 2 * d,
  "Folosești prima linie. " + a + " + " + b + "·" + c + " + " + d + "·2",
  [a + b * c, c, a + 2 * d],
])
calc("pi", "Regulator PI discret", (a, b, c, d) => [
  "Care este comanda u[k] = Kp·e[k] + Ki·I[k], dacă I[k] = I[k−1] + e[k]T?",
  row("Kp|Ki|e[k]|I[k−1]|T", a, b, c, d, 1),
  a * c + b * (d + c),
  "Actualizezi mai întâi integrala la " +
    (d + c) +
    ". Comanda este " +
    a +
    "·" +
    c +
    " + " +
    b +
    "·" +
    (d + c),
  [a * c + b * d, a * c, b * (c + d)],
])
calc("pd", "Regulator PD", (a, b, c, d) => [
  "Determină u[k] cu derivata aproximată prin diferență înapoi.",
  row("Kp|Kd|e[k−1]|e[k]|T", a, b, c, c + d, 1),
  a * (c + d) + b * d,
  "u = Kp·e[k] + Kd·(e[k]−e[k−1])/T. Diferența este " + d + ".",
  [a * (c + d), a * c + b * d, (a + b) * (c + d)],
])
calc("step", "Identificare din răspuns", (a, b, c) => [
  "Care este câștigul static estimat din datele staționare?",
  table(["Regim", "u", "y"], ["Inițial", c, a], ["Final", c + b, a + b * a]),
  a,
  "Folosești variațiile. Δy/Δu = " + a * b + "/" + b,
  [a * b, b, a + b],
])
calc("observer", "Corecția estimării", (a, b, c, d) => [
  "Cât este estimarea după corecția x⁺ = x⁻ + K(y − x⁻)?",
  blocks("Estimare scalară", "x⁻ = " + a, "y = " + (a + 4 * b), "K = 0,25"),
  a + b,
  "Inovația este " + 4 * b + ". Corecția reprezintă un sfert din ea.",
  [a + 4 * b, b, a - b],
])
calc("petriNet", "Rețele Petri", (a, b, c, d) => [
  "Câte jetoane sunt în P₂ după două declanșări ale tranziției T? Arcele au ponderile afișate.",
  draw("petri", "Marcaj inițial", ["P₁", "P₂", "T"], [a + 4, b, d]),
  b + 2 * d,
  "Fiecare declanșare consumă un jeton din P₁ și adaugă " +
    d +
    " în P₂. Sunt suficiente jetoane pentru două declanșări.",
  [b + d, b - 2, b + 2],
])
calc("tank", "Bilanț de volum", (a, b, c, d) => [
  "Câți litri sunt în rezervor după " + d + " minute la debite constante? Nu se atinge capacitatea maximă.",
  blocks("Bilanț", "Intră " + (b + c) + " L/min", "Inițial " + a + " L", "Ies " + b + " L/min"),
  a + c * d,
  "Volumul se modifică cu debitul net " + c + " L/min timp de " + d + " minute.",
  [c * d, a + (b + c) * d, a + b * d],
  "L",
])
calc("pidtime", "Constanta de timp", (a, b, c) => [
  "La ce moment atinge răspunsul la treaptă aproximativ 63,2% din variația totală?",
  blocks("Condiții inițiale nule", "Treaptă", "G(s) = " + a + "/(" + b + "s + 1)", "y"),
  b,
  "Forma standard este K/(τs + 1). Pentru t = τ, 1 − e⁻¹ ≈ 0,632.",
  [a, a * b, 2 * b],
  "s",
])
calc("servo", "Cinematică directă", (a, b, c, d) => [
  "Un braț plan are q₁ = 0° și q₂ = 90° relativ la primul segment. Ce coordonată x are vârful?",
  draw("arm", "Bază la origine", ["L₁ = " + a + " cm", "L₂ = " + b + " cm", "vârf"]),
  a,
  "x = L₁cos(q₁) + L₂cos(q₁ + q₂). Al doilea segment este vertical.",
  [a + b, a - b, 0, b],
  "cm",
])
calc("gear", "Transmisie", (a, b, c, d) => [
  "Roțile dințate se angrenează direct. Care este modulul turației de ieșire?",
  blocks("Transmisie ideală", "n₁ = " + a * b * 10 + " rpm", "Z₁ = " + 10 * c, "Z₂ = " + 10 * c * b),
  10 * a,
  "n₂ = n₁Z₁/Z₂. Raportul dinților este 1/" + b + ".",
  [10 * a * b, 10 * a * b * b, a],
  "rpm",
])
calc("plc", "Scanare PLC", (a, b, c, d) => [
  "Un semnal devine activ la t=0, când temporizatorul începe numărătoarea. La ce scanare se observă prima dată că timpul presetat a expirat?",
  row("Perioadă|Temporizare|Primul test", a + " ms", a * b + 1 + " ms", "t = 0"),
  (b + 1) * a,
  "Verificările au loc la multipli de " +
    a +
    " ms. Trebuie rotunjit în sus până la primul multiplu suficient.",
  [a * b, a * b + 1, (b + 2) * a],
  "ms",
])
calc("factoryRate", "Capacitate de producție", (a, b, c, d) => {
  const v = [a, b, c]
  return [
    "La regim staționar, câte piese pe oră poate livra cel mult linia în serie? Nu există pierderi.",
    blocks("Capacități", ...v.map((n, i) => "S" + (i + 1) + " · " + n * 10 + "/h")),
    10 * Math.min(...v),
    "Ritmul este limitat de cea mai lentă stație.",
    [...v.map((n) => 10 * n), 10 * (a + b + c)],
  ]
})
calc("scale", "Scară și cotare", (a, b) => [
  "Ce lungime reală are segmentul desenat?",
  row("Scară|Pe plan", "1 : " + 10 * b, a + " mm"),
  10 * a * b,
  "Scara este raportul desen/realitate. Înmulțești cota măsurată cu " + 10 * b + ".",
  [a * b, a, 100 * a * b],
  "mm",
])
calc("cncMove", "Coordonate incrementale", (a, b, c, d) => [
  "În modul incremental, ce coordonată X rezultă după ambele deplasări?",
  blocks("mm", "X₀ = " + a, "ΔX = +" + (b + c), "ΔX = −" + c),
  a + b,
  "Deplasările se adună la poziția inițială. " + a + " + " + (b + c) + " − " + c,
  [a + b + c, b, a - c],
  "mm",
])
calc("avail", "Disponibilitate", (a, b, c, d) => [
  "Alege disponibilitatea staționară în procente. MTBF reprezintă timpul mediu în funcțiune între defectări.",
  row("MTBF|MTTR", (20 - b) * a + " h", b * a + " h"),
  100 - 5 * b,
  "Raportul este MTBF/(MTBF + MTTR). Înmulțești cu 100 pentru procente.",
  [5 * b, 100 - b, 100 - a],
  "%",
])
calc("mask", "Măști de biți", (a, b, c, d) => {
  const x = 16 * a + b,
    y = x & 15
  return [
    "Ce valoare zecimală rămâne după operația x & 0x0F?",
    arr(x.toString(2).padStart(8, "0").split("").map(Number)),
    y,
    "Masca 00001111 păstrează ultimii patru biți, în ordinea afișată de la MSB la LSB.",
    [a, x, x - y, 15],
  ]
})
calc("asmTrace", "Urmărirea registrelor", (a, b, c) => [
  "Ce valoare zecimală conține EAX la final? Sintaxă Intel.",
  code("mov eax, " + a, "mov ebx, " + b, "add eax, ebx", "shl eax, 1", "sub eax, " + c),
  2 * (a + b) - c,
  "După adunare EAX = " +
    (a + b) +
    ". Deplasarea cu un bit la stânga dublează valoarea, apoi scazi " +
    c +
    ".",
  [a + b - c, a + 2 * b - c, 2 * (a + b)],
])
calc("cache", "Cache cu mapare directă", (a, b, c, d) => {
  const size = 2 ** d,
    block = 4 * a + c
  return [
    "În ce linie ajunge octetul indicat? Liniile sunt numerotate de la 0.",
    row("Adresă în octeți|Octeți / bloc|Linii", block * 8 + b, 8, size),
    block % size,
    "Blocul este ⌊adresă/8⌋ = " + block + ". Linia este restul împărțirii la " + size + ".",
    [b % size, Math.floor(block / size), block, 0, 1],
  ]
})
calc("pipelineCPU", "Pipeline ideal", (a, b, c) => [
  "În câte cicluri se termină toate instrucțiunile, fără hazarduri? O instrucțiune nouă intră în fiecare ciclu.",
  blocks(a + " instrucțiuni · un ciclu pe etaj", "IF", "ID", "EX", "MEM", "WB"),
  a + 4,
  "Umpli conducta în 5 cicluri. Următoarele " + (a - 1) + " instrucțiuni se termină câte una pe ciclu.",
  [a * 5, a, 5 + a],
])
calc("page", "Memorie virtuală", (a, b, c) => [
  "Care este adresa fizică în octeți? Pagina logică " + a + " este prezentă în RAM.",
  row("Dimensiune pagină|Cadru fizic|Adresă virtuală", "256 B", b, a * 256 + 3 * c),
  256 * b + 3 * c,
  "Deplasamentul " + 3 * c + " rămâne neschimbat. Baza cadrului este " + b * 256 + ".",
  [256 * b, a * 256 + 3 * c, 256 * b + a],
])
calc("sjf", "Planificare SJF", (a, b, c, d) => {
  const t = [a, b, c].sort((x, y) => x - y)
  return [
    "Toate procesele sosesc la t=0. Care este suma timpilor de așteptare sub SJF nepreemptiv?",
    bars("CPU · ms", [a, b, c], ["P1", "P2", "P3"]),
    2 * t[0] + t[1],
    "Le ordonezi după durată. Timpii de așteptare sunt 0, " + t[0] + " și " + (t[0] + t[1]) + ".",
    [a + b + c, t[0] + t[1], t[2]],
    "ms",
  ]
})
calc("edf", "Planificare EDF", (a, b, c, d, r) => {
  const p = Array.from({ length: 4 }, (_, i) => a + 2 * i)
  for (let i = 3; i > 0; i--) {
    const j = r(i + 1)
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  return [
    "Toate joburile sunt gata la t=0. Ce job alege primul EDF? Răspunde prin numărul jobului.",
    bars("Termen absolut · ms", p, ["J1", "J2", "J3", "J4"]),
    p.indexOf(a) + 1,
    "EDF alege termenul absolut minim, aici t=" + a + " ms.",
    [1, 2, 3, 4],
  ]
})
calc("timer", "Temporizator", (a, b, c, d) => [
  "După câte microsecunde survine evenimentul de comparare? Se numără de la 0 la TOP inclusiv.",
  row("Ceas|Prescaler|TOP", b + " MHz", "÷ " + b, 10 * a - 1),
  10 * a,
  "După divizare rezultă 1 MHz. Un ciclu complet are TOP+1 tacte.",
  [10 * a - 1, 10 * a * b, a],
  "μs",
])
calc("flip", "Bistabil D", (a, b, c, d, r) => {
  const v = Array.from({ length: 7 }, () => r(2)),
    k = 2 + r(4)
  return [
    "Ce valoare zecimală formează biții Q de la fronturile " +
      k +
      ", " +
      (k + 1) +
      " și " +
      (k + 2) +
      ", în această ordine (MSB întâi)?",
    draw(
      "timing",
      "Fronturi crescătoare",
      v.map((q, i) => String(i + 1)),
      v,
    ),
    parseInt(v.slice(k - 1, k + 2).join(""), 2),
    "La frontul activ se memorează D. Cei trei biți sunt " + v.slice(k - 1, k + 2).join("") + ".",
    [0, 2, 4, 6, 7],
  ]
})
calc("mux", "Multiplexor", (a, b, c, d, r) => {
  const vals = [a, a + b, a + b + c, a + b + c + d],
    k = r(4)
  return [
    "Care este ieșirea multiplexorului de cuvinte 4:1 pentru S₁S₀ = " + k.toString(2).padStart(2, "0") + "?",
    row("I₀|I₁|I₂|I₃", ...vals),
    vals[k],
    "Selecția binară indică direct intrarea I" + k + ".",
    vals,
  ]
})
calc("sumC", "Vectori și indici în C", (a, b, c, d) => [
  "Ce număr afișează fragmentul C?",
  code(
    "int v[] = {" + [a, b, c, d, a + b].join(", ") + "};",
    "int s=0;",
    "for(int i=0; i<5; i+=2)",
    "    s += v[i];",
    'printf("%d",s);',
  ),
  2 * a + b + c,
  "Se folosesc indicii 0, 2 și 4. Aduni " + a + " + " + c + " + " + (a + b) + ".",
  [a + b + c + d, b + d, a + c],
])
calc("memory", "Structuri și aliniere", (a, b, c, d) => [
  "Pe platforma dată, care este sizeof(struct S)? char ocupă 1 octet, int are mărime și aliniere de 4 octeți. Structura e aliniată la 4, cu padding minim.",
  code("struct S {", "    char text[" + a + "];", "    int id;", "    char flags[" + b + "];", "};"),
  4 * (Math.ceil(a / 4) + 1 + Math.ceil(b / 4)),
  "Completezi primul tablou până la multiplu de 4, adaugi int, apoi rotunjești tot la multiplu de 4.",
  [a + b + 4, 4 * Math.ceil(a / 4) + 4 + b, a + b + 8, 16, 20],
  "B",
])
calc("seek", "Fișiere binare", (a, b, c) => [
  "Ce indice are înregistrarea citită? Toate înregistrările au aceeași dimensiune și fișierul este suficient de lung. Indicii încep cu 0.",
  code(
    "long size = " + 4 * c + ";",
    "fseek(f, " + a + "*size, SEEK_SET);",
    "fseek(f, " + b + "*size, SEEK_CUR);",
    "fread(buf, size, 1, f);",
  ),
  a + b,
  "Prima poziționare este absolută, apoi avansezi relativ cu " + b + " înregistrări.",
  [a, b, (a + b) * 4 * c],
])
calc("fold", "Map, filter, fold", (a, b, c, d) => {
  const v = [a, b, c, d, a + 1, b + 1],
    ev = v.filter((x) => x % 2 === 0)
  return [
    "Ce rezultat produce lanțul funcțional?",
    code("xs = [" + v.join(", ") + "]", "ys = filter even xs", "sum (map (*2) ys)"),
    ev.reduce((s, n) => s + 2 * n, 0),
    "După filtrare rămân " + ev.join(", ") + ". Dublezi fiecare element și însumezi.",
    [ev.length, ev.reduce((s, n) => s + n, 0), 2 * v.length],
  ]
})
calc("dfa", "Automate finite", (a, b, c, d, r) => {
  const digits = Array.from({ length: 5 + c }, () => r(2))
  return [
    "Automatul începe în starea 0. În ce stare ajunge după cuvântul " + digits.join("") + "?",
    table(["Stare", "0", "1"], ...[0, 1, 2, 3].map((x) => [x, x, (x + 1) % 4])),
    digits.reduce((s, n) => s + n, 0) % 4,
    "Simbolul 0 nu schimbă starea. Fiecare 1 avansează circular. Calculezi numărul de biți 1 modulo 4.",
    [0, 1, 2, 3],
  ]
})
calc("postfix", "Expresii postfixate", (a, b, c, d) => [
  "Ce valoare rămâne în stivă după evaluarea expresiei postfixate?",
  blocks("Notație poloneză inversă", a + " " + b, "+", c + " ×", d + " −"),
  (a + b) * c - d,
  "La fiecare operator extragi întâi operandul drept, apoi pe cel stâng. Expresia este (" +
    a +
    " + " +
    b +
    ") · " +
    c +
    " − " +
    d +
    ".",
  [a + b * c - d, (a + b) * (c - d), d - (a + b) * c],
])
calc("join", "Cardinalitate JOIN", (a, b, c, d) => [
  "Câte rânduri întoarce SELECT * FROM R INNER JOIN S ON R.k=S.k ?",
  table(["k", "număr în R", "număr în S"], ["A", a, b], ["B", c, d], ["C", b, 0]),
  a * b + c * d,
  "Pentru fiecare cheie înmulțești multiplicitățile. Cheia C nu are pereche. " +
    a +
    "·" +
    b +
    " + " +
    c +
    "·" +
    d,
  [a + b + c + d, a + c, b + d],
])
calc("index", "Index B+", (a, b, c) => [
  "Câte pagini frunză sunt necesare dacă toate sunt umplute la capacitate, cu excepția ultimei?",
  row("Intrări|Capacitate pe pagină", a * b + 1, b),
  a + 1,
  "După " + a + " pagini pline rămâne o intrare pentru încă o pagină.",
  [a, b, a * b],
])
calc("tx", "Tranzacții", (a, b, c) => [
  "Care este soldul final? Tranzacțiile rulează în ordine, fără alte operații.",
  blocks("Sold inițial " + 10 * a, "T₁ +" + b, "COMMIT", "T₂ −" + c, "ROLLBACK"),
  10 * a + b,
  "Prima tranzacție persistă, iar a doua este anulată integral.",
  [10 * a + b - c, 10 * a, 10 * a - c],
])
calc("quorum", "Replicare și cvorum", (a, b, c, d) => [
  "Care este cel mai mic cvorum de citire R pentru care R + W > N?",
  row("Replici N|Cvorum scriere W", 2 * a + 1, a + (c % a) + 1),
  a + 1 - (c % a),
  "Pentru a garanta intersecția, R trebuie să fie strict mai mare decât N − W. Alegi N − W + 1.",
  [a, 2 * a + 1, 1, a + 2],
])
calc("latency", "Întârziere de transmisie", (a, b, c) => [
  "Cât durează serializarea pachetului? Folosește 1 Mb/s = 10⁶ bit/s.",
  blocks("Fără propagare", a * b * 125 + " B", b + " Mb/s", "receptor"),
  a,
  "Transformi octeții în biți și împarți la debit. Rezultatul în ms este 8L/(1.000·R).",
  [a * b, 8 * a, a / 8],
  "ms",
])
calc("through", "Debit pe traseu", (a, b, c, d) => [
  "Ce debit util maxim permite traseul ideal, fără trafic concurent?",
  blocks("Mb/s", "A → B  " + a, "B → C  " + b, "C → D  " + (c + 1)),
  Math.min(a, b, c + 1),
  "Veriga cu cel mai mic debit limitează transferul.",
  [a, b, c + 1, a + b + c + 1],
  "Mb/s",
])
calc("bits", "Informație și codare", (a, b, c) => [
  "Câți biți sunt necesari pentru fiecare simbol într-un cod binar de lungime fixă minimă?",
  row("Simboluri distincte|Apariții", 2 ** b + (c % 2), 100 * a),
  b + (c % 2),
  "Alegi cel mai mic k cu 2ᵏ cel puțin egal cu numărul de simboluri.",
  [b - 1, b, b + 1, b + 2],
])
calc("radio", "Modulație digitală", (a, b) => [
  "Care este debitul brut dacă simbolurile transmit toate combinațiile posibile de biți?",
  row("Constelație|Rată", 2 ** b + " simboluri", a + " kbaud"),
  a * b,
  "Fiecare simbol codifică log₂ M = " + b + " biți. Înmulțești cu rata de simbol.",
  [2 ** b * a, 2 * a, b + a],
  "kb/s",
])
calc("speed", "Legea lui Amdahl", (a, b, c) => [
  "Care este timpul final, în secunde, pe " + b + " procesoare cu accelerare ideală a părții paralele?",
  bars("Durată pe 1 procesor (s)", [a, b * c], ["Serial", "Paralel"]),
  a + c,
  "Partea serială durează " + a + " s. Împarți doar " + b * c + " s la " + b + ".",
  [a + b * c, c, a * b + c],
  "s",
])
calc("scaling", "Dimensionare cloud", (a, b, c) => [
  "De câte instanțe identice este nevoie cel puțin, la distribuție uniformă?",
  row("Cereri/s|Capacitate / instanță", a * b * 10 + c, b * 10),
  a + 1,
  "Împarți cererile la capacitatea unei instanțe și rotunjești în sus. Ultimele " +
    c +
    " cereri cer o instanță suplimentară.",
  [a, a + 2, b],
])
calc("frames", "Imagini necomprimate", (a, b, c) => [
  "Câți octeți ocupă imaginea RGB necomprimată fără antet sau padding?",
  row("Lățime|Înălțime|Biți / canal", a * 10, b * 10, 8),
  300 * a * b,
  "Fiecare pixel are 3 canale de câte un octet. Dimensiunea este 3 · lățime · înălțime.",
  [100 * a * b, 2400 * a * b, 400 * a * b],
  "B",
])
calc("median", "Filtrare mediană", (a, b, c, d, r) => {
  const v = [0, a, a + b, 255, b, c, 2 * a, d, 4 * b]
  for (let i = 8; i > 0; i--) {
    const j = r(i + 1)
    ;[v[i], v[j]] = [v[j], v[i]]
  }
  const u = v.slice().sort((x, y) => x - y)
  return [
    "Ce valoare ia pixelul central după aplicarea filtrului median 3×3?",
    grid("Intensități", v),
    u[4],
    "Ordonezi valorile " + u.join(", ") + ". Alegi al cincilea element.",
    [u[3], u[5], v[4], 0, 255],
  ]
})
calc("conv2", "Filtrare spațială", (a, b, c, d) => [
  "Aplică în centrul ferestrei filtrul cu pondere 4 în centru, −1 la cei patru vecini direcți și 0 pe diagonale. Cât este răspunsul brut?",
  grid("Fereastră 3 × 3", [0, b, 2, c, a, d, 1, b, 0]),
  4 * a - 2 * b - c - d,
  "În calcul intră centrul și vecinii de sus, jos, stânga și dreapta. 4·" +
    a +
    " − 2·" +
    b +
    " − " +
    c +
    " − " +
    d,
  [4 * a, 2 * b + c + d, 4 * a + 2 * b + c + d],
])
calc("transform", "Transformări 2D", (a, b, c, d) => [
  "Calculează coordonata x finală. Rotația este în jurul originii, în sens trigonometric.",
  blocks("Transformări în ordine", "P(" + a + ", " + b + ")", "R(90°)", "T(+" + c + ", +" + d + ")"),
  c - b,
  "Rotația duce (x,y) în (−y,x). După translație abscisa este −" + b + " + " + c + ".",
  [a + c, b + c, a + d],
])
calc("project", "Proiecție perspectivă", (a, b, c) => [
  "Calculează coordonata u în modelul camerei pinhole, u = fX/Z + cₓ.",
  row("X|Z|f|cₓ", a, b, 10 * b, 100 * c),
  10 * a + 100 * c,
  "Raportul f/Z este 10. Aplici deplasarea centrului optic după scalare.",
  [10 * a, b * a + 100 * c, 10 * b + 100 * c],
  "px",
])
calc("distance", "Clasificare 1-NN", (a, b, c) => [
  "Cât este distanța Manhattan între cei doi vectori?",
  table(["Vector", "x", "y"], ["A", a, b], ["B", a + c, b + 2 * c]),
  3 * c,
  "Aduni diferențele absolute de pe cele două axe. |Δx| + |Δy| = " + c + " + " + 2 * c,
  [c, 2 * c, 5 * c * c],
])
calc("neural", "Neuron ReLU", (a, b, c, d) => [
  "Ce valoare produce neuronul? Aplică ReLU după adăugarea biasului.",
  draw("neur", "Neuron cu două intrări", ["x₁ = " + a, "x₂ = " + b, "bias = −" + c]),
  Math.max(0, 2 * a - b - c),
  "Suma ponderată este 2·" +
    a +
    " − " +
    b +
    " − " +
    c +
    ". Funcția ReLU ia maximul dintre această sumă și 0.",
  [2 * a - b, 2 * a + b - c, 0, 2 * a],
])
calc("dense", "Parametri antrenabili", (a, b, c) => [
  "Câți parametri are stratul complet conectat? Fiecare neuron de ieșire are un bias.",
  blocks("Strat dens", a + " intrări", b + " neuroni"),
  (a + 1) * b,
  "Există " + a * b + " ponderi și " + b + " biasuri.",
  [a * b, a + b, a * b + a],
])
calc("astar", "Căutare A*", (a, b, c, d) => {
  const v = [a + b, c + d, a + d, b + c]
  return [
    "Ce valoare f are nodul extras în continuare de A*?",
    table(["OPEN", "g", "h"], ["A", a, b], ["B", c, d], ["C", a, d], ["D", b, c]),
    Math.min(...v),
    "Calculezi f = g + h pentru fiecare nod. Din " + v.join(", ") + " alegi minimul.",
    v,
  ]
})
calc("rules", "Inferență înainte", (a, b, c, d) => [
  "Care este scorul după aplicarea fiecărei reguli o singură dată, în ordine?",
  table(["Condiție", "Acțiune"], ["inițial", "S = " + a], ["S ≥ " + b, "S += " + c], ["S par", "S += " + d]),
  (() => {
    const x = a + (a >= b ? c : 0)
    return x + (x % 2 ? 0 : d)
  })(),
  "Recitești scorul după fiecare regulă. După prag, S = " +
    (a + (a >= b ? c : 0)) +
    ". Adaugi " +
    d +
    " doar dacă noua valoare este pară.",
  [a, a + c, a + d, a + c + d],
])
calc("qlearn", "Actualizare Q", (a, b, c) => [
  "Calculează Q nou = Q + α(r + γ·max Q′ − Q).",
  row("Q|α|r|γ|max Q′", 2 * a, "0,5", 2 * b, "0,5", 4 * c),
  a + b + c,
  "Ținta este " + (2 * b + 2 * c) + ". Cu α = 0,5 iei media dintre țintă și Q curent.",
  [2 * a, 2 * b + 2 * c, b + c],
])
calc("nlpSize", "Tokeni și n-grame", (a, b, c) => [
  "Câte ferestre contigue de lungime " + c + " conține secvența, fără padding?",
  arr(Array.from({ length: a + c }, (_, i) => b + i)),
  a + 1,
  "Pentru n tokeni, prima fereastră începe la 0 și ultima la n−k. Sunt n−k+1 ferestre.",
  [a, a + c, c, a + 2],
])
calc("avgSeries", "Medie mobilă", (a, b, c, d) => [
  "Calculează ultima medie mobilă simplă, cu fereastra de 3 eșantioane.",
  wave("Seria x[t]", [a, d, b, b + c, b + 2 * c]),
  b + c,
  "Folosim doar ultimele trei valori. Suma este " + (3 * b + 3 * c) + ", împărțită la 3.",
  [b + 2 * c, b, 3 * b + 3 * c],
])
calc("partitions", "Procesare distribuită", (a, b, c) => [
  "În câte runde se termină toate partițiile? Un executor termină o partiție pe rundă.",
  row("Partiții|Executori", a * b + 1, b),
  a + 1,
  "După " + a + " runde rămâne o singură partiție. Este necesară încă o rundă.",
  [a, b, a * b],
])
calc("matrixQ", "Stări cuantice", (a, b, c, d) => [
  "Care este probabilitatea de a măsura starea |1⟩ în baza standard, în procente?",
  row("α (starea 0)|β (starea 1)", "√(" + (20 - a) + "/20)", "√(" + a + "/20)"),
  5 * a,
  "Regula lui Born dă |β|² = " + a + "/20. Înmulțești cu 100.",
  [100 - 5 * a, a, 20 - a],
  "%",
])
calc("audit", "Politici de acces", (a, b, c) => [
  "Pentru combinațiile din tabel câte solicitări trec? Politica cere simultan rol valid și MFA.",
  table(["Rol", "MFA", "Cereri"], ["✓", "✓", a], ["✓", "–", b], ["–", "✓", c], ["–", "–", 2]),
  a,
  "Doar prima linie îndeplinește ambele condiții.",
  [a + b, a + c, a + b + c],
])
calc("riskLoss", "Valoare așteptată", (a, b, c) => [
  "Folosind modelul E = probabilitate × impact, care este pierderea așteptată în scenariul didactic?",
  row("Probabilitate|Impact", b * 10 + " %", 100 * a + " unități"),
  10 * a * b,
  "Înmulțești " + 100 * a + " cu " + fmt(b / 10) + ".",
  [a * b, 100 * a, 100 * b],
])
calc("coverage", "Acoperirea testelor", (a, b, c) => [
  "Ce procent din ramuri a fost acoperit?",
  bars("Ramuri", [a, 20 - a], ["Testate", "Netestate"]),
  5 * a,
  "Acoperire = testate / total · 100. Totalul este 20.",
  [100 - 5 * a, a, 20 - a],
  "%",
])
calc("complexity", "Complexitate ciclomatică", (a, b) => [
  "Graful de control este conex și are o singură ieșire. Care este complexitatea ciclomatică?",
  row("Noduri N|Arce E|Componente P", a + b, a + 2 * b, 1),
  b + 2,
  "Aplici E − N + 2P, adică " + (a + 2 * b) + " − " + (a + b) + " + 2.",
  [b, b + 1, a + b],
])
calc("critical", "Drumul critic", (a, b, c, d) => [
  "Activitățile B și C încep ambele după A. D așteaptă ambele rezultate. Cât durează proiectul cu resurse suficiente?",
  draw("dag", "Durate în zile", ["A · " + a, "B · " + b, "C · " + c, "D · " + d]),
  a + Math.max(b, c) + d,
  "Se parcurge cel mai lung drum. Aduni A, durata mai mare dintre B și C, apoi D.",
  [a + b + c + d, Math.max(b, c) + d, a + Math.min(b, c) + d],
  "zile",
])
calc("conversion", "Rata de conversie", (a, b, c) => [
  "Ce procent dintre vizitatori au finalizat înscrierea?",
  blocks("Pâlnie de conversie", 100 * b + " vizitatori", 20 * b + " interesați", a * b + " înscrieri"),
  a,
  "Împarți " + a * b + " înscrieri la numărul inițial de vizitatori și înmulțești cu 100.",
  [5 * a, 20, a * b],
  "%",
])
calc("breakEven", "Pragul de rentabilitate", (a, b, c) => [
  "Câte unități trebuie vândute pentru a acoperi exact cheltuielile?",
  row("Cost fix|Preț/unitate|Cost variabil/unitate", a * b, c + b, c),
  a,
  "Fiecare unitate contribuie cu " +
    b +
    " după scăderea costului variabil. Împarți costul fix la contribuția unitară.",
  [a * b, c + b, (a * b) / (b + c)],
])
calc("pace", "Analiza timpilor", (a, b, c) => [
  "Care este timpul mediu pe tură, în secunde?",
  bars("Timpi pe ture (s)", [50 + a, 50 + a + b, 50 + a - b], ["Tura 1", "Tura 2", "Tura 3"]),
  50 + a,
  "Abaterile de +" + b + " și −" + b + " se compensează. Aduni timpii și împarți la trei.",
  [50 + a + b, 50 + a - b, 3 * (50 + a)],
])
calc("sportScore", "Punctaj de joc", (a, b, c) => [
  "Câte puncte a marcat echipa de baschet în această repriză?",
  bars("Aruncări reușite", [a, b, c], ["1 pct", "2 pct", "3 pct"]),
  a + 2 * b + 3 * c,
  "Înmulțești fiecare număr de reușite cu valoarea aruncării. Totalul este " +
    a +
    " + " +
    2 * b +
    " + " +
    3 * c +
    ".",
  [a + b + c, 2 * (a + b + c), a + 2 * b + c],
])
calc("sheets", "Referințe în foaia de calcul", (a, b, c) => [
  "Ce valoare apare în C3 când copiezi formula din C2 cu un rând mai jos?",
  table(["Rând", "A", "B", "C"], [2, b, c, "=A2*$B$2"], [3, a, b + 5, "?"]),
  a * c,
  "A2 devine A3. Referința absolută $B$2 rămâne fixă. Rezultă " + a + " × " + c + ".",
  [b * c, a * (b + 5), a + c],
])
calc("logicQuery", "Unificare și soluții", (a, b, c) => [
  "Câte valori întregi distincte ale lui X satisfac interogarea?",
  code(
    "ok(X) :- between(" + a + ", " + (a + 2 * b) + ", X),",
    "         0 is (X - " + a + ") mod 2.",
    "?- ok(X).",
  ),
  b + 1,
  "between include ambele capete. Se acceptă " +
    a +
    ", " +
    (a + 2) +
    ", …, " +
    (a + 2 * b) +
    ", din doi în doi.",
  [b, 2 * b, 2 * b + 1],
])
calc("incident", "Matrice de confuzie", (a, b, c, d) => [
  "Pentru clasa pozitivă care este precizia (precision), în procente? Rotunjește la cel mai apropiat întreg.",
  table(["Predicție / real", "Pozitiv", "Negativ"], ["Pozitiv", a, b], ["Negativ", c, d]),
  Math.round((100 * a) / (a + b)),
  "Din cele " + (a + b) + " predicții pozitive, " + a + " sunt corecte. Precision = TP/(TP+FP).",
  [
    Math.round((100 * a) / (a + c)),
    Math.round((100 * (a + d)) / (a + b + c + d)),
    Math.round((100 * b) / (a + b)),
  ],
  "%",
])
calc("degree", "Grad într-o rețea", (a, b, c, d, r) => {
  const x = Array.from({ length: 16 }, () => r(2)),
    k = r(4)
  return [
    "Care este gradul nodului " + "ABCD"[k] + " în acest graf neorientat?",
    draw("pair", "Rețea bipartită", ["A", "B", "C", "D", "1", "2", "3", "4"], x),
    x.slice(k * 4, k * 4 + 4).filter(Boolean).length,
    "Numeri muchiile care au un capăt în nodul indicat. Vârfurile izolate au grad zero.",
    [2, 3, 1, 0, 4],
  ]
})
calc("evolution", "Selecție proporțională", (a, b, c) => [
  "Selecție de tip ruletă. Cât este probabilitatea de selecție a individului B?",
  bars("Fitness", [a, b, 20 - a - b], ["A", "B", "C"]),
  5 * b,
  "Raportezi fitness-ul lui B la suma valorilor, adică " + b + "/20.",
  [5 * a, 5 * (20 - a - b), 100 - 5 * b],
  "%",
])
calc("frequency", "Rată de descărcare", (a, b, c) => [
  "Înregistrarea durează " +
    b +
    " secunde. Care este frecvența medie a impulsurilor? Fiecare 1 indică un eveniment.",
  wave(
    "Ferestre succesive",
    Array.from({ length: 2 * c + 3 }, (_, i) => Number(i % 2 === 0)),
  ),
  (c + 2) / b,
  "Împarți numărul de evenimente (" +
    (c + 2) +
    ") la durata în secunde. Rezultatele sunt rotunjite la cel mult cinci zecimale.",
  [c + 2, 2 * c + 3, (c + 1) / b],
  "Hz",
])
calc("margin", "Interval de incertitudine", (a, b, c) => [
  "Câștigul nominal K poate varia cu ±" +
    b +
    "%. Care este maximul ieșirii în modul pentru blocul static y = K·u?",
  blocks("Model cu incertitudine", "u = " + c, "K₀ = " + a, "y"),
  a * c * (1 + b / 100),
  "Pentru u pozitiv și K pozitiv, alegi extremitatea superioară K₀·(1 + " +
    b +
    "/100), apoi înmulțești cu u.",
  [a * c, a * c * (1 - b / 100), a * (1 + b / 100)],
])
// Two independent observations per item. The distractors pair actual alternatives from the same discipline.
function cases(
  id: string,
  title: string,
  encoded: string,
  question = "Ce pereche identifică corect situațiile A și B?",
) {
  const list = encoded.split(/\|(?![01]⟩)/).map((x) => x.split("~"))
  reg(id, title, (a, b, c, d, r, v) => {
    const i = v % list.length,
      j = (i + 1 + r(list.length - 1)) % list.length
    const rest = list.filter((_, k) => k !== i && k !== j)
    const [x, y] = [list[i], list[j]],
      u = rest[r(rest.length)],
      z = rest.find((t) => t !== u)!
    const pair = (p: string[], q: string[]) => "A → " + p[0] + "   ·   B → " + q[0]
    return answer(
      question,
      table(["Caz", "Date"], ["A", x[1]], ["B", y[1]]),
      pair(x, y),
      [pair(y, x), pair(u, y), pair(x, z)],
      "A · " + x[0] + " — " + x[2] + "\nB · " + y[0] + " — " + y[2],
    )
  })
}
cases(
  "integrity",
  "Integritate academică",
  "Fabricare~În tabel apar interviuri care nu au avut loc.~Sunt inventate date noi.|Falsificare~O valoare măsurată este modificată intenționat pentru a confirma ipoteza.~Rezultatul real este denaturat.|Plagiat~Un paragraf străin este tradus și prezentat ca idee proprie.~Traducerea nu înlocuiește atribuirea sursei.|Citat direct~Textul original este redat exact, între ghilimele, cu autor, an și pagină.~Se delimitează clar textul preluat.|Parafrază atribuită~Concluzia altui autor este reformulată în cuvinte proprii cu trimitere bibliografică.~Se păstrează proveniența ideii, cu o formulare nouă.",
)
cases(
  "paper",
  "Structura unei lucrări",
  "Metodă~Am repetat fiecare măsurare de 30 de ori, cu aceeași configurație.~Aici se explică procedura reproductibilă.|Rezultate~Mediana latenței a scăzut de la 12 la 8 ms.~Se raportează o observație numerică.|Limitări~Testele pe o singură placă nu permit generalizarea la alte procesoare.~Se delimitează ce putem deduce.|Ipoteză~Ne așteptăm ca dublarea cache-ului să reducă timpul de execuție.~Se formulează o predicție testabilă.|Bibliografie~Lista completă a lucrărilor citate, cu autor, titlu, an și identificator.~Aceasta permite regăsirea surselor.",
)
cases(
  "study",
  "Proiectarea experimentelor",
  "Variabilă independentă~Experimentatorul alege între loturi de 16, 32 și 64 de exemple.~Aceasta este valoarea manipulată.|Variabilă dependentă~Pentru fiecare lot se înregistrează timpul de antrenare ca rezultat.~Aceasta este măsura urmărită.|Control~Se păstrează aceeași placă video în toate încercările.~Factorul este menținut constant.|Factor de confuzie~Loturile mari sunt testate exclusiv pe calculatoare mai rapide.~Viteza mașinii variază sistematic odată cu tratamentul.|Replicare~Pentru fiecare configurație, experimentul este refăcut independent de zece ori.~Repetițiile permit evaluarea variabilității.",
)
cases(
  "team",
  "Echipă și comunicare",
  "Ascultare activă~Înțeleg că prioritatea ta este stabilitatea. Am înțeles bine?~Reformularea verifică înțelegerea.|Feedback specific~În raport lipsește unitatea axei Y. Poți adăuga ms?~Se indică o observație și o acțiune concretă.|Delegare~Ioana preia decizia asupra graficelor, cu predare joi.~Este transferată responsabilitatea unei sarcini.|Escaladare~Două echipe nu cad de acord asupra bugetului și solicită decizia sponsorului.~Problema ajunge la un nivel de decizie superior.|Retrospectivă~După iterație echipa alege o îmbunătățire pentru modul de lucru.~Se analizează procesul pentru ciclul următor.",
)
cases(
  "learn",
  "Învățare și memorie",
  "Reactualizare activă~Reconstitui demonstrația cu materialul închis.~Aduci informația din memorie.|Repetiție spațiată~Reiei aceeași temă după 1, 3 și 7 zile.~Intervalele dintre sesiuni cresc.|Intercalare~În aceeași sesiune alternezi probleme de trei tipuri.~Exersezi alegerea strategiei între tipuri diferite.|Elaborare~Explici legătura unei noțiuni noi cu un model deja cunoscut.~Construiești conexiuni cu cunoștințe anterioare.|Metacogniție~Compari ce credeai că vei rezolva cu scorul real și îți ajustezi strategia.~Monitorizezi și reglezi propria învățare.",
)
cases(
  "ped",
  "Proiectare didactică",
  "Diagnostică~Înainte de unitate se verifică prerechizitele pentru adaptarea cursului.~Se determină nivelul inițial.|Formativă~La jumătatea lecției profesorul ajustează explicația după răspunsurile clasei.~Informația modifică instruirea în curs.|Sumativă~La finalul semestrului se acordă nota pentru competențele dobândite.~Se certifică rezultatele finale.|Autoevaluare~Elevul își apreciază singur produsul pe baza unei rubrici.~Autorul și evaluatorul coincid.|Evaluare între colegi~Fiecare echipă apreciază produsul altei echipe.~Evaluatorul este un coleg.",
  "Ce formă de evaluare este ilustrată explicit în fiecare caz?",
)
cases(
  "business",
  "Documente și roluri",
  "Ofertă~Furnizorul propune o cantitate, un preț și un termen de livrare.~Sunt propuse condițiile tranzacției.|Comandă~Cumpărătorul solicită expedierea a 30 de unități din catalog.~Solicitarea vine de la client.|Factură~Vânzătorul enumeră bunurile livrate, prețurile unitare și suma de plată.~Documentul detaliază suma facturată.|Proces-verbal de recepție~Ambele părți consemnează verificarea cantității și a stării la sosire.~Se documentează primirea.|Act adițional~Părțile semnează un document care modifică termenul din contractul inițial.~Acesta consemnează o modificare convenită.",
)
cases(
  "marketMix",
  "Mixul de marketing",
  "Produs~Aplicația primește un mod offline.~Se schimbă funcționalitatea oferită.|Preț~Abonamentul pentru studenți este redus la jumătate.~Se modifică suma cerută.|Distribuție~Aplicația este disponibilă și în magazinul platformei universitare.~Se adaugă un canal de acces.|Promovare~Lansarea este anunțată printr-o campanie video.~Acțiunea comunică oferta către public.",
)
cases(
  "fitness",
  "Reguli și competiții",
  "Ștafetă~Atleții aceleiași echipe își transmit un martor.~Predarea martorului leagă segmentele de alergare.|Volei~Echipa folosește ridicarea pentru a pregăti atacul peste fileu din trei atingeri.~Ridicarea pregătește lovitura de atac.|Baschet~Jucătorul reia driblingul după ce l-a încheiat, fără intervenția altui jucător.~Este un exemplu de dublu dribling.|Tenis~Scorul într-un game ajunge la 40–40.~În sistemul clasic urmează egalitate și avantaj.",
)
const fill = "Cu ce completezi corect fiecare spațiu liber?"
cases(
  "eng",
  "English · grammar",
  "has been~The server ___ online since Monday.~Since leagă un moment trecut de prezent.|were~The files ___ restored yesterday.~Files cere plural, iar yesterday indică trecutul.|will be~Tomorrow the patch ___ deployed for the first time.~Tomorrow indică viitorul și deployed cere aici auxiliarul pasiv.|is~Each module ___ currently running.~Each module este subiect singular la prezent.|have been~Both tests ___ failing since noon.~Both indică plural, iar since cere aici perfectul continuu.",
  fill,
)
cases(
  "englishDoc",
  "English · technical writing",
  "Prerequisites~Before installing, make sure you have Node 24.~Sunt condiții de pornire.|Troubleshooting~If the screen stays blank, reload the page.~Simptomul este urmat de o remediere.|Changelog~Version 2.1 added offline export.~Se enumeră schimbări între versiuni.|Expected result~After pressing Save, a green check should appear.~Este descris rezultatul așteptat.|Steps to reproduce~1. Open a file. 2. Select Print. 3. Press Escape.~Secvența permite reproducerea unei probleme.",
)
cases(
  "french",
  "Français · grammaire",
  "avons~Nous ___ testé le programme hier.~Auxiliarul avoir se acordă cu nous.|ont~Les étudiantes ___ fini le rapport.~Subiectul este la persoana a treia plural.|avez~Vous ___ installé le logiciel.~Vous cere forma avez.|a~Luc ___ corrigé la fonction.~Luc este la persoana a treia singular.|as~Tu ___ oublié le fichier.~Tu cere forma as.",
  fill,
)
cases(
  "frenchDoc",
  "Français · documentation",
  "Objectif~Le but est de réduire le temps de calcul.~Le but anunță scopul.|Matériel~Un ordinateur et deux capteurs sont nécessaires.~Se enumeră echipamentele.|Résultat~La tension mesurée est de cinq volts.~Este dată valoarea măsurată.|Procédure~Ouvrez le dossier puis lancez le test.~Imperativele indică pașii.|Limite~Le système ne fonctionne que sous Linux.~Ne … que introduce o restricție.",
)
cases(
  "german",
  "Deutsch · Grammatik",
  "dem~Wir arbeiten mit ___ neuen Computer.~Mit cere dativ, Computer este masculin.|den~Ich öffne ___ Ordner. (Singular)~Complementul direct masculin singular cere acuzativ.|die~Hier ist ___ Datei.~Die Datei este feminin la nominativ.|das~Wir testen ___ Programm.~Das Programm este neutru la acuzativ.|der~Wir helfen ___ Studentin.~Helfen cere dativ, iar Studentin este feminin.",
  fill,
)
cases(
  "germanDoc",
  "Deutsch · Dokumentation",
  "Ziel~Wir wollen den Speicherbedarf senken.~Wollen exprimă intenția.|Voraussetzung~Python muss bereits installiert sein.~Este o condiție prealabilă.|Anleitung~Klicken Sie danach auf Speichern.~Este o instrucțiune directă.|Ergebnis~Der Test dauerte fünf Sekunden.~Este raportată o durată observată.|Fehlermeldung~Datei nicht gefunden.~Este anunțată o eroare.",
)
cases(
  "pattern",
  "Șabloane de proiectare",
  "Observer~Mai multe panouri se abonează la modificările unui singur model.~Schimbarea este notificată abonaților.|Strategy~La rulare alegi unul dintre mai mulți algoritmi interschimbabili de rutare.~Politica este încapsulată separat.|Adapter~Un obiect traduce interfața veche a bibliotecii în interfața cerută de client.~Este rezolvată o incompatibilitate de interfață.|Decorator~Înfășori un flux în alt flux cu aceeași interfață pentru a adăuga contorizare.~Se adaugă dinamic o responsabilitate.|Singleton~Clasa asigură singură o instanță unică accesibilă global.~Este restricționată instanțierea.",
)
cases(
  "usability",
  "Evaluarea interfețelor",
  "Stare vizibilă~La încărcare apare procentul transferat.~Utilizatorul vede progresul.|Prevenirea erorilor~Nu poți selecta o dată finală anterioară începerii.~Interfața oprește o stare invalidă.|Controlul utilizatorului~Poți anula imediat ultima modificare.~Operația este reversibilă.|Consistență~Aceeași pictogramă indică salvarea în toate ecranele.~Convenția este stabilă.|Recunoaștere~Lista ultimelor documente înlocuiește memorarea căilor.~Opțiunile sunt vizibile.",
)
cases(
  "security",
  "Proprietăți de securitate",
  "Confidențialitate~Un raport trebuie să rămână ilizibil pentru cei fără permisiune.~Obiectivul este restricționarea divulgării.|Integritate~Sistemul detectează modificările neautorizate ale raportului.~Se urmărește păstrarea conținutului.|Disponibilitate~Serviciul răspunde în continuare după căderea unui nod.~Se menține accesul la serviciu.|Autentificare~Portalul verifică identitatea declarată la conectare.~Se stabilește cine este utilizatorul.|Autorizare~După conectare, rolul decide dacă utilizatorul poate modifica raportul.~Se verifică dreptul asupra operației.",
)
cases(
  "cryptoUse",
  "Alegerea mecanismului",
  "Semnătură digitală~Oricine cu cheia publică verifică autorul și integritatea pachetului semnat.~Verificarea este publică, semnarea folosește cheia privată.|MAC~Două servicii verifică autenticitatea mesajelor cu o cheie secretă comună, fără a ascunde textul.~Eticheta de autentificare depinde de secret.|Hash fără cheie~Se calculează o amprentă publică a fișierului pentru comparația cu un digest de referință de încredere.~Operația este deterministă și nu cere cheie.|Criptare autentificată~Un singur mecanism simetric trebuie să ascundă mesajul și să detecteze modificările.~AEAD asigură confidențialitate și autentificarea datelor.",
)
cases(
  "compilation",
  "Etapele compilării",
  "Analiză lexicală~Caracterele x=42 sunt grupate în identificator, operator și literal.~Rezultă un șir de tokeni.|Analiză sintactică~Tokenii sunt organizați într-un arbore conform gramaticii.~Se determină structura expresiei.|Verificarea tipurilor~Compilatorul respinge suma dintre un număr și o funcție fără conversii definite.~Este verificată compatibilitatea operanzilor.|Optimizare~Expresia constantă 3*4 este înlocuită cu 12 înainte de execuție.~Se aplică evaluarea constantelor.|Generare de cod~Reprezentarea intermediară este tradusă în instrucțiuni ale procesorului.~Este produs codul țintă.",
)
cases(
  "normalize",
  "Modelare relațională",
  "Cheie primară~Identificator unic și nenul ales pentru a distinge rândurile.~Identifică fiecare înregistrare.|Cheie externă~Coloana curs_id din Înscrieri face referire la cheia din Cursuri.~Este o legătură referențială.|Dependență parțială~Numele studentului depinde numai de student_id din cheia compusă (student_id, curs_id).~Un subset propriu al cheii determină atributul neprim.|Dependență tranzitivă~id_student → id_grupă → sală, iar id_grupă nu este supercheie în Studenți.~Sala este determinată indirect printr-un atribut necheie.",
)
cases(
  "text",
  "Prelucrarea textului",
  "Tokenizare~«citește cartea» → [citește, cartea]~Enunțul este segmentat.|Lematizare~«cărților» → «carte»~Este recuperată forma de dicționar.|Etichetare morfosintactică~«aleargă» → VERB~Se identifică partea de vorbire.|Recunoaștere de entități~«Cluj-Napoca» → LOCALITATE~Se identifică un nume propriu și tipul acestuia.|Analiză de sentiment~«Mi-a plăcut mult» → pozitiv~Se clasifică polaritatea mesajului.",
)
cases(
  "quantumOps",
  "Porți cuantice",
  "X~Poarta schimbă |0⟩ cu |1⟩ și invers, fără fază suplimentară.~Este inversarea bitului în baza standard.|Z~Păstrează |0⟩ și trimite |1⟩ în −|1⟩.~Se schimbă semnul amplitudinii a doua.|H~Trimite |0⟩ în (|0⟩+|1⟩)/√2 și |1⟩ în (|0⟩−|1⟩)/√2.~Este transformarea Hadamard.|CNOT~Inversează bitul țintă doar dacă bitul de control este 1 în baza de calcul.~Este o operație controlată pe doi qubiți.",
)
cases(
  "ledger",
  "Registre distribuite",
  "Bloc~Mai multe tranzacții sunt grupate într-o structură care referă predecesorul.~Grupul constituie o unitate a lanțului.|Consens~Participanții trebuie să cadă de acord asupra ordinii validate.~Se urmărește o istorie comună.|Arbore Merkle~Rezumatele frunzelor sunt combinate perechi până rămâne un singur rezumat.~Rădăcina angajează întregul set ordonat.|Contract inteligent~O regulă programată pe platformă actualizează automat starea la apel.~Logica este executată ca parte a tranziției de stare.",
)
cases(
  "layers",
  "Arhitecturi de învățare",
  "Convoluție~Același nucleu este aplicat peste fiecare regiune a imaginii.~Greutățile sunt partajate spațial.|Recurență~Starea de la pasul t−1 este folosită explicit pentru a calcula pasul t.~Există o dependență de starea anterioară.|Atenție~Scorurile query–key determină suma ponderată a vectorilor value.~Ponderile sunt dependente de context.|Dropout~În antrenare, activări alese aleator sunt anulate temporar.~Este o tehnică de regularizare.|Max pooling~În fiecare fereastră 2×2 se păstrează doar maximul.~Scade rezoluția păstrând răspunsul local maxim.",
)
reg("avlTree", "AVL · alegerea arborelui", (a, b, c, d, r) => {
  const base = [a, a + b, a + b + c, a + b + c + d]
  const seq = [
    [2, 1, 0, 3],
    [2, 0, 1, 3],
    [1, 2, 3, 0],
    [1, 3, 2, 0],
  ][r(4)].map((i) => base[i])
  const tree = (which: number) => {
    // shape is encoded in level order, including empty child positions
    const slots = [
      [1, 0, 2, -1, -1, -1, 3],
      [2, 1, 3, 0],
      [1, 0, 3, -1, -1, 2],
      [2, 0, 3, -1, 1],
    ][which]
    return draw(
      "bst",
      "",
      slots.map((i) => (i < 0 ? "" : String(base[i]))),
    )
  }
  const right = seq[3] === base[3] ? 0 : 1
  return answer(
    "Ce arbore AVL obții după aceste inserări succesive într-un arbore inițial gol? Reechilibrezi după fiecare inserare.",
    arr(seq),
    tree(right),
    [0, 1, 2, 3].filter((i) => i !== right).map(tree),
    "Primele trei inserări cer o rotație simplă sau dublă. Rădăcina devine mediana lor, " +
      base[right + 1] +
      ". Ultima cheie, " +
      seq[3] +
      ", se adaugă " +
      (right ? "în stânga minimului" : "în dreapta maximului") +
      ". Factorii de echilibru rămân între −1 și 1.",
  )
})
reg("bstTrace", "BST · parcurgeri", (a, b, c, d, r) => {
  const nums = [a, a + b, a + b + c, a + b + c + d, a + b + c + d + 1, a + b + c + d + 4, a + b + c + d + 7]
  const ids = [
    [3, 1, 0, 2, 5, 4, 6],
    [0, 1, 2, 3, 4, 5, 6],
    [0, 2, 1, 4, 6, 5, 3],
    [3, 1, 5, 0, 2, 4, 6],
  ]
  const i = r(4)
  const series = (j: number) => arr(ids[j].map((k) => nums[k]))
  return answer(
    "Ce secvență produce parcurgerea " +
      ["în preordine", "în inordine", "în postordine", "pe niveluri"][i] +
      ", de la stânga la dreapta?",
    draw(
      "bst",
      "Arbore binar",
      ids[3].map((k) => String(nums[k])),
    ),
    series(i),
    [0, 1, 2, 3].filter((j) => i !== j).map(series),
    [
      "Vizitezi rădăcina, apoi subarborele stâng și pe cel drept.",
      "Vizitezi stânga, rădăcina și dreapta. Într-un arbore binar de căutare obții cheile în ordine crescătoare.",
      "Copiii sunt parcurși înaintea părintelui, stânga înaintea dreptei.",
      "O coadă FIFO păstrează ordinea pe niveluri. La fiecare nod inserezi întâi copilul stâng.",
    ][i] +
      " Rezultă " +
      ids[i].map((k) => nums[k]).join(" → ") +
      ".",
  )
})
calc("criticalSlack", "Rezerve de timp", (a, b, c, d) => [
  "Cu câte zile poți întârzia începutul activității B fără să întârzii finalul proiectului? Toate activitățile încep cât de devreme pot.",
  draw("dag", "Durate în zile", ["A · " + a, "B · " + b, "C · " + (b + c), "D · " + d]),
  c,
  "B și C încep după A. D trebuie să le aștepte pe ambele. Diferența dintre duratele C și B este " +
    (b + c) +
    " − " +
    b +
    ".",
  [a, b, b + c, a + b + c + d],
])
calc("dagPaths", "Graf orientat aciclic", (a, b, c, d) => [
  "Fiecare nod durează cât arată numărul de lângă el. Cât costă drumul minim A → D, incluzând nodurile de la capete?",
  draw("dag", "Costuri pe noduri", ["A · " + a, "B · " + b, "C · " + c, "D · " + d]),
  a + Math.min(b, c) + d,
  "În D ajungi fie prin B, fie prin C. Compari " +
    (a + b + d) +
    " și " +
    (a + c + d) +
    ". Suma mai mică dă costul minim.",
  [a + b + c + d, Math.min(b, c) + d, a + Math.max(b, c) + d],
])
