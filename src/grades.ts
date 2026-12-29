// Inputs are strings so that a Romanian decimal comma and in-progress edits survive a draft.
export type Part = { name: string; grade: string; weight: string; min?: string }
export type Mark = { final?: string; parts?: Part[] }
export type Markbook = { records: Record<string, Mark>; options: Record<string, string> }
export type Subject = {
  id: string
  name: string
  credits: number
  kind: string
  domain: string
  semester: number
  sheet: string
}
export type Group = { key: string; semester: number; credits: number; choices: Subject[]; subject?: Subject }
export const emptyBook: Markbook = { records: {}, options: {} }
export function decimal(value: string, min: number, max: number) {
  const s = value.trim()
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(s)) return null
  const n = Number(s.replace(",", "."))
  return n >= min && n <= max ? n : null
}
export function partsResult(parts: Part[]) {
  let points = 0,
    weight = 0,
    graded = 0,
    valid = true,
    blocked = false
  for (const part of parts) {
    const w = decimal(part.weight, 0.01, 100),
      g = decimal(part.grade, 0, 10)
    const min = part.min?.trim() ? decimal(part.min, 0, 10) : 0
    if (w === null || min === null || (part.grade.trim() && g === null)) {
      valid = false
      continue
    }
    weight += Math.round(100 * w)
    if (g === null) continue
    if (g < min) blocked = true
    graded += Math.round(100 * w)
    points += Math.round(100 * w) * Math.round(100 * g)
  }
  return {
    valid,
    weight: weight / 100,
    graded: graded / 100,
    blocked,
    partial: valid && graded ? points / (100 * graded) : null,
    average: valid && graded === 10000 && weight === 10000 ? points / 1000000 : null,
  }
}
export function result(m?: Mark) {
  const direct = m?.final || ""
  const parts = partsResult(m?.parts || [])
  const value = direct === "A" ? 10 : direct === "R" ? 4 : direct ? decimal(direct, 1, 10) : parts.average
  const estimated = !direct && value !== null
  return { value, estimated, passed: value !== null && value >= 5 && !(estimated && parts.blocked) }
}
export function groups(rows: Subject[], options: Markbook["options"]) {
  const map = new Map<string, Group>()
  for (const row of rows) {
    // Optional extras and the separate degree defense fall outside the year's 60 credits.
    if (row.kind === "FA" || row.domain === "defense") continue
    const key = row.kind === "OP" ? row.id.split(".")[0] : row.id
    const group =
      map.get(key) || ({ key, choices: [], credits: row.credits, semester: row.semester } as Group)
    group.choices.push(row)
    map.set(key, group)
  }
  return Array.from(map.values()).map((group) => ({
    ...group,
    subject:
      group.choices.length === 1 ? group.choices[0] : group.choices.find((x) => x.id === options[group.key]),
  }))
}
export function totals(list: Group[], book: Markbook) {
  let points = 0,
    earned = 0,
    planned = 0,
    missing = 0,
    estimated = 0,
    failed = 0
  for (const group of list) {
    planned += group.credits
    const mark = result(group.subject ? book.records[group.subject.id] : undefined)
    if (mark.value === null) {
      missing++
      continue
    }
    if (mark.estimated) estimated++
    if (!mark.passed) {
      failed++
      continue
    }
    earned += group.credits
    points += mark.value * group.credits
  }
  const available = missing !== list.length
  return {
    points,
    earned,
    planned,
    missing,
    estimated,
    failed,
    average: earned ? points / earned : null,
    // UTCN 2026–27 Art. 12.8 uses a fixed denominator even when some courses are failed.
    annual: available && planned === 60 ? points / 60 : null,
    complete: !missing && !estimated && planned === 60,
  }
}
