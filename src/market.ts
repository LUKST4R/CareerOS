export const countries: Record<string, string[]> = {
  ro: ["Romania", "România"],
  de: ["Germany", "Germania"],
  fr: ["France", "Franța"],
  pl: ["Poland", "Polonia"],
  gb: ["United Kingdom", "Regatul Unit"],
  us: ["United States", "SUA"],
  es: ["Spain", "Spania"],
  pt: ["Portugal", "Portugalia"],
  it: ["Italy", "Italia"],
  nl: ["Netherlands", "Olanda"],
  ch: ["Switzerland", "Elveția"],
  hu: ["Hungary", "Ungaria"],
}
export const clean = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
export function posting(j: any, board: string, market: string) {
  const l = j.location || {},
    title = String(j.name || "").trim(),
    id = String(j.id)
  if (!title || l.country?.toLowerCase() !== market || !/^\d+$/.test(id) || j.active === false) return null
  const early =
    ["entry_level", "internship"].includes(j.experienceLevel?.id) ||
    /intern\b|junior|working student|internship|graduate|trainee|student|apprentice|stagiar|werkstudent|praktik|alternance|stage\b|becari|estágio|tirocinio|staż/i.test(
      title,
    )
  const tech =
    /software|embedded|junior (it|qa)|engineer|data|program|digit|test|automat|electr|artificial|cloud|python|developer|java|informat|robot|devops|network|\b(it|ai|sap|qa|bi|ict|erp|web|ml|c#|sql)\b|analyst|cyber|fullstack|frontend|backend|c\+\+|inginer|développeur|entwicklung|entwickler/i.test(
      title,
    )
  return {
    id: "sr-" + board + "-" + id,
    board,
    market,
    posting: id,
    title,
    early,
    tech,
    remote: !!l.remote,
    company: String(j.company?.name || board),
    location: [l.city, countries[market][0], l.remote ? "Remote" : l.hybrid ? "Hybrid" : ""]
      .filter(Boolean)
      .join(", "),
    link: "https://jobs.smartrecruiters.com/" + board + "/" + id,
    date: String(j.releasedDate || "").slice(0, 10),
    desc: "",
    skills: [] as string[],
  }
}
export function details(j: any) {
  const v = j.jobAd?.sections || {}
  const cleanText = (s: string) =>
    String(s || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&nbsp;/g, " ")
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, " ")
      .trim()
  return [cleanText(v.qualifications?.text), cleanText(v.jobDescription?.text)]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 3200)
}
