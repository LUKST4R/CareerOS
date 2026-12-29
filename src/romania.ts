import type { Job } from "./core"
const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
const cityNames: Record<string, string> = {
  bucharest: "București",
  bucuresti: "București",
  "cluj napoca": "Cluj-Napoca",
  cluj: "Cluj-Napoca",
  iasi: "Iași",
  brasov: "Brașov",
  timisoara: "Timișoara",
  "targu mures": "Târgu Mureș",
  pitesti: "Pitești",
  ploiesti: "Ploiești",
  constanta: "Constanța",
  bacau: "Bacău",
  galati: "Galați",
  romania: "România",
}
export const jobTerms = (s: string) =>
  fold(s)
    .replace(/bucharest/g, "bucuresti")
    .replace(/[-,]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
const text = (s: unknown) =>
  String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(
      /&(amp|quot|#39|nbsp|lt|gt);/g,
      (_, n: string) => ({ amp: "&", quot: '"', "#39": "' ", nbsp: " ", lt: "<", gt: ">" })[n] || " ",
    )
    .replace(/\s+/g, " ")
    .trim()
const city = (s: string) =>
  cityNames[jobTerms(s)] || text(s).replace(/\p{Lu}{3,}/gu, (m) => m[0] + m.slice(1).toLowerCase())
const security =
  /cyber|info.?sec|devsecops|appsec|infosec|threat|malware|security (engineer|analyst|architect|consultant|research|operations|test)|information security|cloud security|network security|product security|securitate (it|ciber)|\b(soc|siem|iam|pentest|osint|iso.?27001|vulnerability|it security|incident response)\b/i
export const isCyber = (s: string) => security.test(fold(s))
export const isIT = (title: string) =>
  isCyber(title) ||
  /software|applied scientist|technical program|powerbi|analytics|quality assurance|data governance|site reliability|tech lead|devops|web design|test automat|data (scien|analy|engine|architect|manage|model|platform|special)|big data|baze de date|database|developer|programator|[a-z]stack|frontend|backend|full.?stack|front.?end|back.?end|programmer|programming|digital design|cloud|network|technical support|tech support|application|product owner|product manager|business analy|solution architect|embedded|technology|technologies|telecom|informatica|infrastructur[ae] (it|engineer)|linux|systems? (administrator|engineer|architect)|administrator (retea|sistem)|sysadmin|hardware|firmware|robotic|test engineer|automation engineer|machine learning|inteligenta artificiala|artificial intelligence|internet of things|help.?desk|service desk|inginer (sistem|de retea|automat)|engineer.*(platform|data|test|system)|electric design|digital transformation|platform engineer|python|javascript|angular|react\.js|\b(ia|ai|it|bi|ict|erp|web|ml|dba|sql|qa|sre|iot|soc|sap|abap|ui|ux|cto|l1|l2|l3|fpga|vhdl|rpa|java|php|golang|crm|oracle|android|ios|cobol|ruby|kubernetes|frontend|backend|scrum|support engineer|informatica|unity|game|mainframe|salesforce|servicenow)\b|\.net\b|c\+\+|c#/i.test(
    fold(title),
  )
const early =
  /\b(intern|junior|internship|graduate|working student|student|apprentice|trainee|stagiar|debutant|entry.?level|practica|jr)\b/i
function hash(s: string) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h >>> 0).toString(36)
}
function safe(s: string) {
  try {
    const u = new URL(s)
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      !u.hostname.includes(".") ||
      /^(?:[\d.]+)$|\.(?:local|internal|test)$/.test(u.hostname) ||
      (u.pathname === "/" && !u.search)
    )
      return ""
    return u.href
  } catch {
    return ""
  }
}
function companyName(input: string) {
  const s = text(input)
    .replace(/\s+S\.?R\.?L\.?$|\s+S\.?A\.?$/i, "")
    .trim()
  return s
    .replace(/^(?:ROBERT BOSCH|Bosch Romania)$/i, "Bosch Group")
    .replace(/^auchan (retail )?rom[aâ]nia$/i, "Auchan România")
    .replace(/^emerson$/i, "Emerson")
    .replace(/^bmw techworks romania$/i, "BMW TechWorks Romania")
    .replace(/^Endava Romania$/i, "Endava")
    .replace(/^Accesa IT Systems$/i, "Accesa")
    .replace(/^BITDEFENDER$/i, "Bitdefender")
    .replace(/^NTT DATA ROMANIA$/i, "NTT DATA Romania")
    .replace(/^Garmin Cluj$/i, "Garmin")
    .replace(/^Tremend Software Consulting$/i, "Tremend")
}
const sourcesGH: Record<string, string> = {
  Bitdefender: "scbitdefendersrl",
  Stripe: "stripe",
  Bitpanda: "bitpanda",
}
export const providers = ["peviitor.ro", "DevJob", "Hipo", "Microsoft", "Amazon", ...Object.keys(sourcesGH)]
function canonical(link: string) {
  const m = link.match(/smartrecruiters\.com\/([^/]+)\/(\d+)/i)
  if (m) return "sr-" + m[1].toLowerCase() + "-" + m[2]
  const s = new URL(link)
  for (const x of Array.from(s.searchParams.keys()))
    if (/^(utm_|ref$|source$|gh_src$)/i.test(x)) s.searchParams.delete(x)
  return s.href.replace(/\/$/, "")
}
export function companies(rows: Job[]) {
  const labels = new Map<string, string>()
  return rows.map((j) => {
    if (j.market !== "ro") return j
    const name = companyName(j.company),
      k = jobTerms(name)
    if (!labels.has(k)) labels.set(k, name)
    return { ...j, company: labels.get(k)! }
  })
}
// Group matching titles only within an employer and location, keeping every distinct posting link.
export function groupRomanianJobs(rows: Job[]) {
  const clean = (s: string) =>
    jobTerms(s)
      .replace(/[^a-z0-9+#.]+/g, " ")
      .trim()
  const priority = (j: Job) =>
    j.source === "Hipo" || j.source === "DevJob" ? 2 : j.source === "peviitor.ro" ? 1 : 0
  const byKey = new Map<string, Job>()
  const byTitle = new Map<string, Set<string>>()

  const grouped: Job[] = []
  for (const item of rows.slice().sort((x, y) => priority(x) - priority(y))) {
    if (item.market !== "ro" || !item.link || !item.company || !item.title || !item.location) {
      grouped.push(item)
      continue
    }
    const firm = jobTerms(item.company)
    const title = firm + "|" + clean(item.title)
    const location =
      item.location
        .split(",")
        .map(jobTerms)
        .filter((v) => v && !/^(romania|ro|hybrid|remote|hibrid)$/.test(v))
        .map((v) => (v === "cluj" ? "cluj napoca" : v))
        .sort()
        .join(",") || "romania"
    const key = title + "|" + location
    const otherLocations = byTitle.get(title) || new Set<string>()
    // A portal occasionally omits the city. Only attach it to a unique matching location.
    const otherKey =
      location === "romania" && priority(item) === 2 && otherLocations.size === 1
        ? [...otherLocations][0]
        : key
    const found = byKey.get(otherKey)
    if (found) {
      found.otherPostings = [
        ...(found.otherPostings || []),
        {
          source: item.source || "SmartRecruiters",
          link: item.link,
          date: item.date,
          location: item.location,
        },
      ]
      found.tech ||= item.tech
      found.early ||= item.early
      found.keywords = [...new Set([found.keywords, item.keywords].filter(Boolean))].join(" ").slice(0, 500)
      continue
    }
    const job = { ...item }
    otherLocations.add(key)
    byTitle.set(title, otherLocations)
    byKey.set(key, job)
    grouped.push(job)
  }
  return grouped
}
export function merge(jobs: Job[]) {
  const urls = new Set<string>(),
    ids = new Set<string>()
  // Prefer a first-party feed over an index when both offer the same link.
  return jobs
    .slice()
    .sort((a, b) => Number(a.source === "peviitor.ro") - Number(b.source === "peviitor.ro"))
    .filter((j) => {
      if (!j.link || !safe(j.link)) return false
      const k = canonical(j.link)
      if (urls.has(k) || ids.has(j.id)) return false
      urls.add(k)
      ids.add(j.id)
      return true
    })
}
export function relevant(j: Job, term: string, city: string, mode: string) {
  const title = j.title + " " + (j.keywords || "")
  const q = jobTerms(term)
  const hay = jobTerms(title + " " + j.company)
  const ok = /^(cyber ?security|cyber|infosec|securitate cibernetica)$/.test(q)
    ? isCyber(title)
    : q.split(" ").every((x) => hay.includes(x))
  return (
    ok &&
    jobTerms(j.location).includes(jobTerms(city)) &&
    (mode === "all" ||
      (mode === "cyber" && isCyber(title)) ||
      (mode === "early" && j.early) ||
      (mode === "tech" && j.tech) ||
      (mode === "both" && j.tech && j.early) ||
      (mode === "remote" && j.remote) ||
      (mode === "hybrid" && /hybrid|hibrid/i.test(j.location)))
  )
}
export function distribute(rows: Job[], sort: string) {
  const list = rows
    .slice()
    .sort(
      (a, b) =>
        (sort === "early" ? Number(b.early) - Number(a.early) : 0) ||
        (b.date || "").localeCompare(a.date || "") ||
        a.company.localeCompare(b.company),
    )
  if (sort !== "mix") return list
  const counts = new Map<string, number>()
  return list
    .map((j) => {
      const key = companyName(j.company).toLowerCase(),
        n = counts.get(key) || 0
      counts.set(key, n + 1)
      return { j, n }
    })
    .sort((a, b) => a.n - b.n || Number(b.j.early) - Number(a.j.early))
    .map((x) => x.j)
}
type Read = (url: string, html?: boolean) => Promise<any>
export async function collect(source: string, read: Read, today = Date.now()) {
  const jobs: Job[] = []
  function add(
    title: string,
    company: string,
    place: string,
    link: string,
    date: string,
    mode = "",
    tags = "",
    junior = false,
    tech?: boolean,
  ) {
    title = text(title)
    company = companyName(company)
    link = safe(link)
    const time = Date.parse(date)
    if (!link || !company || !title || time > today + 86400000 || !Number.isFinite(time)) return
    const remote = /remote|de acasa/i.test(mode + " " + place) && !/hybrid/i.test(mode)
    const places = Array.from(
      new Set(
        place
          .split(/[,;|]/)
          .map((s) => city(s.trim()))
          .filter((x) => x && !/^(românia|ro|multiple locations|remote|hybrid|all cities)$/i.test(x)),
      ),
    )
    const location = [...places, "România", remote ? "Remote" : /hybrid/i.test(mode) ? "Hybrid" : ""]
      .filter(Boolean)
      .join(", ")
    jobs.push({
      id: "ro-" + hash(canonical(link)),
      board: source,
      source,
      market: "ro",
      title,
      company,
      location,
      link,
      date: new Date(time).toISOString().slice(0, 10),
      desc: "",
      skills: [],
      keywords: text(tags).slice(0, 250),
      early: junior || early.test(fold(title)),
      tech: tech ?? isIT(title),
      remote,
    })
  }
  if (source === "peviitor.ro") {
    for (let page = 1; page <= 16; page++) {
      const d = (await read("https://api.peviitor.ro/v1/search/?page=" + page + "&rows=1000")).response
      if (!Array.isArray(d?.docs) || !Number.isFinite(d.numFound) || (!d.docs.length && d.numFound > 0))
        throw Error("feed")
      for (const j of d.docs) {
        if (
          (j.expirationdate && Date.parse(j.expirationdate) < today) ||
          /expired|deleted|inactive/i.test(j.status) ||
          today - Date.parse(j.date) > 90 * 86400000
        )
          continue
        const tags = Array.isArray(j.tags) ? j.tags.join(" ") : ""
        add(
          j.title,
          j.company,
          [j.city, j.county].flat().filter(Boolean).join(", "),
          j.url,
          j.date,
          j.workmode || j.remote || "",
          tags,
          false,
          isIT(j.title) || isIT(tags),
        )
      }
      if (page * 1000 >= d.numFound) break
    }
  } else if (source === "DevJob") {
    const list = await read("https://devjob.ro/api/jobsLight")
    if (!Array.isArray(list)) throw Error("feed")
    for (const j of list) {
      if (
        j.isPaused ||
        !j.jobUrl ||
        (j.deactivatedOn && Date.parse(j.deactivatedOn) > Date.parse(j.activeFrom))
      )
        continue
      const tags = [...(j.technologies || []), ...(j.filterTags || []), j.techCategory, j.metaCategory].join(
        " ",
      )
      add(
        j.name,
        j.company,
        j.cityCategory || "",
        "https://devjob.ro/en/jobs/" + encodeURIComponent(j.jobUrl),
        j.activeFrom,
        j.workplace,
        tags,
        /junior|student/i.test(j.expLevel),
        true,
      )
    }
  } else if (source === "Hipo") {
    const page = async (n: number) => {
      const html: string = await read(
        "https://www.hipo.ro/locuri-de-munca/cautajob/IT-Software/Toate-Orasele/" + n,
        true,
      )
      const result: string[][] = []
      for (const chunk of html.split(/class="job-title"/).slice(1)) {
        const card = chunk.slice(0, 4000)
        const href = card.match(/href="(\/locuri-de-munca\/locuri_de_munca\/\d+\/[^"]+)"/)?.[1]
        const date = card.match(/\b(\d{2})-(\d{2})-(\d{4})\b/)
        const title = text(card.match(/<h5[^>]*>([\s\S]*?)<\/h5>/)?.[1])
        const company = text(card.match(/class="company-name">([\s\S]*?)<\/p>/)?.[1])
        const places = Array.from(card.matchAll(/fa-map-marker[^>]*><\/i>([^<]+)/g), (m) => text(m[1])).join(
          ", ",
        )
        if (
          !date ||
          !href ||
          !company ||
          !title ||
          /cei mai doriti angajatori|jumpstart|programe de internship|bursa de tech|eveniment|webinar|targul de|career fair|career day|open day|hackathon/i.test(
            fold(title),
          )
        )
          continue
        result.push([
          title,
          company,
          places,
          "https://www.hipo.ro" + href.replaceAll("&amp;", "&"),
          [date[3], date[2], date[1]].join("-"),
        ])
      }
      if (!result.length) throw Error("feed")
      for (const [t, c, l, u, d] of result)
        add(
          t,
          c,
          l,
          u,
          d,
          "",
          "",
          false,
          isIT(t) ||
            /architect|engineer|analyst|digital|solution|tech|data|security|platform|scientist|product|automation|support|analist|consultant/i.test(
              t,
            ),
        )
      return Number(html.match(/Toate-Orasele\/(\d+)" title="last page"/)?.[1] || 1)
    }
    const last = Math.min(24, await page(1))
    for (let n = 2; n <= last; n += 3)
      await Promise.all(Array.from({ length: Math.min(3, last - n + 1) }, (_, i) => page(n + i)))
  } else if (source === "Microsoft") {
    for (let n = 0; n < 500; n += 10) {
      const { data } = await read(
        "https://apply.careers.microsoft.com/api/pcsx/search?domain=microsoft.com&location=Romania&start=" +
          n,
      )
      if (!Array.isArray(data?.positions)) throw Error("feed")
      for (const j of data.positions) {
        const l = j.locations.filter((s: string) => /romania/i.test(s))
        if (l.length && /^\/careers\/job\/\d+$/.test(j.positionUrl))
          add(
            j.name,
            source,
            l.join(", "),
            "https://apply.careers.microsoft.com" + j.positionUrl,
            new Date(j.postedTs * 1000).toISOString(),
            j.workLocationOption,
            j.department,
          )
      }
      if (n + data.positions.length >= data.count || !data.positions.length) break
    }
  } else if (source === "Amazon") {
    for (let n = 0; n < 1000; n += 100) {
      const data = await read(
        "https://www.amazon.jobs/en/search.json?normalized_country_code%5B%5D=ROU&result_limit=100&offset=" +
          n,
      )
      if (!Array.isArray(data.jobs)) throw Error("feed")
      for (const j of data.jobs) {
        if (j.country_code === "ROU" && /^\/en\/jobs\/\d+\//.test(j.job_path))
          add(
            j.title,
            source,
            j.city || "",
            "https://www.amazon.jobs" + j.job_path,
            j.posted_date,
            "",
            j.job_category,
            !!j.is_intern,
          )
      }
      if (n + data.jobs.length >= data.hits || !data.jobs.length) break
    }
  } else if (Object.hasOwn(sourcesGH, source)) {
    const data = await read("https://boards-api.greenhouse.io/v1/boards/" + sourcesGH[source] + "/jobs")
    if (!Array.isArray(data.jobs)) throw Error("feed")
    for (const j of data.jobs) {
      const l = text(j.location?.name)
        .split(/;| OR /i)
        .filter((s) =>
          /\b(romania|bucharest|bucuresti|cluj|iasi|timisoara|brasov|oradea|craiova|sibiu)\b/.test(fold(s)),
        )
        .join(", ")
      if (!l || (j.application_deadline && Date.parse(j.application_deadline) < today)) continue
      add(
        j.title,
        source,
        l,
        j.absolute_url,
        j.first_published || j.updated_at,
        j.metadata?.find((x: any) => x.name === "Work Type")?.value || "",
      )
    }
  } else throw Error("source")
  return merge(jobs)
}
