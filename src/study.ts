import type { Course } from "./core"
export const days = (date: string, now: string) => Math.round((Date.parse(date) - Date.parse(now)) / 86400000)
export function agenda(all: Course[], today: string, exam: string) {
  return all
    .flatMap((c, i) =>
      [...(c.date ? [{ name: exam, date: c.date, done: false, kind: exam }] : []), ...(c.tasks || [])].map(
        (x, j) => ({ ...x, i, j, course: c.name, left: days(x.date, today) }),
      ),
    )
    .filter((x) => x.date && !x.done)
    .sort((a, b) => a.left - b.left)
}
export function plan(all: Course[], today: string, hours: number) {
  const events = agenda(all, today, "Exam")
  const weights = all.map((c, i) => {
    const next = events.find((x) => x.i === i && x.left >= 0)
    if (!next && c.date && c.date < today) return 0
    return (c.credits || 5) * (next ? 1 + 14 / (2 + Math.max(0, next.left)) : 1)
  })
  const total = weights.reduce((a, b) => a + b, 0)
  let prev = 0
  return weights.map((w) => {
    const before = prev
    prev += w
    const minutes = (n: number) => Math.round((n * hours * 60) / (total || 1))
    return minutes(prev) - minutes(before)
  })
}
export function calendar(events: ReturnType<typeof agenda>) {
  const clean = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, "\\$&")
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "")
  const fold = (s: string) => {
    let line = "",
      n = 0
    for (const c of s) {
      const b = new TextEncoder().encode(c).length
      if (n + b > 73) {
        line += "\r\n "
        n = 1
      }
      line += c
      n += b
    }
    return line
  }
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CareerOS//Campus//RO",
    "CALSCALE:GREGORIAN",
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      "UID:course-" + e.i + "-" + e.j + "-" + e.date + "@careeros",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + e.date.replaceAll("-", ""),
      "SUMMARY:" + clean(e.course + " · " + e.name),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n")
}
const adminLine =
  /(?:@|https?:|www\.|\b(?:profesorul|lector|predat|preda|asistent|cadru didactic|taught|instructor|conf[ea]renti[a-z]+|consultation|sustinere|coordonat|bibliography|titulara|prof(?:esor(?:ul|a|ului)?|essor)?|conf|lect|dr|ing|asist|titular\w*|coordonator\w*|autor\w*|teacher|author|lecturer|instructor|profesoar\w*|student(?:ul|ii)?|facult\w+|universit\w+|catedra|departament\w*|grupa|grup[ae]|semestr\w+|anul|materi[ae]|pagina|page|orar|orarul|prezenta|sala|evaluare|bibliogra\w+|consultatii|examen\w*|contact|e-?mail|telefon|calendar|copyright|syllabus|univ|slides?|assistant|grading|deadline|prenume|nume(?:le)?|profesor\w+|laboratorul|organizare|secretariat|moodle|zoom|punctaj|credits?|course|curs(?:ul|uri)?|seminar|programa)\b)/i
const normalized = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
export function studyContent(text: string) {
  return text
    .split(/\r?\n/)
    .map((x) =>
      x
        .replace(/^[\s•·▪►–*#]+/, "")
        .replace(
          /^(?:curs(?:ul)?|lecture|capitol(?:ul)?|course|laborator(?:ul)?)\s*(?:nr\.?\s*)?(?:[0-9]+|[IVX]+)\s*[.):–—-]*\s*/i,
          "",
        )
        .trim(),
    )
    .filter((s) => s && !adminLine.test(normalized(s)) && !/^\d+([./-]\d+)*$/.test(s))
    .join("\n")
}
export function definitions(text: string) {
  const rows = studyContent(text).split(/\n|(?<=[.!?])\s+(?=[A-ZĂÂÎȘȚ])/)
  const entries = new Map<string, { term: string; definition: string }>()
  const used = new Set<string>()
  for (const raw of rows) {
    const line = raw.replace(/^\d+(?:\.\d+)*[.)]?\s+/, "").trim()
    const d = line.match(
      /^(.{2,56}?)(?:\s+(?:este definit ca|se definește ca|este|reprezintă|sunt|înseamnă|is defined as|is|are|means|refers to)\s+|\s*[:=]\s*|\s+[–—-]\s+)(.{3,300})$/i,
    )
    if (!d) continue
    const term = d[1].trim(),
      definition = d[2].trim()
    if (term.split(/\s+/).length > 7 || !/[\p{L}]/u.test(term) || /[?!]|\d{2}:\d{2}|\b20\d\d\b/.test(line))
      continue
    if (/^(?:[A-ZĂÎȘȚ][a-zăâîșț]+\s+){1,3}[A-ZĂÎȘȚ][a-zăâîșț]+[.]?$/.test(definition)) continue
    if (
      /^([A-ZĂÎȘȚ][a-zăâîșț]+ ){1,2}[A-ZĂÎȘȚ][a-zăâîșț]+$/.test(term) &&
      !/[()\d+*=]/.test(definition) &&
      definition.split(/\s+/).length < 5
    )
      continue
    if (definition.length < 12 && !/[\d+*/^=]/.test(definition)) continue
    if (used.has(normalized(definition)) || entries.has(normalized(term))) continue
    used.add(normalized(definition))
    entries.set(normalized(term), { term, definition })
    if (entries.size >= 100) break
  }
  return Array.from(entries.values())
}
export function cardAllowed(q: string, a: string) {
  if (!/^(?:Completează|Fill the blank|Explică termenul|Explain the term)/i.test(q)) return true
  return !/^(?:Completează|Fill the blank)/i.test(q) && !adminLine.test(normalized(q + " " + a))
}
export function makeCards(text: string, ro: boolean) {
  return definitions(text)
    .slice(0, 40)
    .map(({ term, definition }) => ({
      q: (ro ? "Explică termenul sau formula „" : "Explain the term or formula “") + term + "”",
      a: definition,
      known: false,
    }))
}
export function gradeStats(grades: NonNullable<Course["grades"]>, goal: number) {
  const weight = grades.reduce((s, x) => s + x.weight, 0),
    points = grades.reduce((s, x) => s + x.grade * x.weight, 0)
  return {
    weight,
    average: weight ? points / weight : 0,
    final: points / 100,
    needed: weight < 100 ? (goal * 100 - points) / (100 - weight) : null,
  }
}
