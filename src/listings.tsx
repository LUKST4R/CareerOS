import { useMemo, useEffect, useState } from "react"
import { Bookmark, MapPin, RefreshCw, Search, ExternalLink } from "lucide-react"
import { useApp } from "./context"
import sources from "./boards.json"
import { countries, posting, details } from "./market"
import { companies, groupRomanianJobs, merge, providers, distribute, relevant } from "./romania"
import { Job, extract, match } from "./core"
type Feed = {
  jobs: Job[]
  at: string
  failed: string[]
  cached?: boolean
  backupAt?: string
  region?: string
}
async function readPosting(path: string) {
  const r = await fetch("https://api.smartrecruiters.com/v1/companies/" + path, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(8500),
  })
  if (!r.ok) throw Error()
  return (await r.json()) as any
}
async function direct(country: string): Promise<Feed> {
  const list = sources[country as keyof typeof sources]
  const results = await Promise.allSettled(
    list.map(async (b) => {
      const rows = []
      for (let offset = 0; offset < 2500; offset += 100) {
        const data = await readPosting(b + "/postings?country=" + country + "&limit=100&offset=" + offset)
        rows.push(...data.content.map((x: any) => posting(x, b, country)).filter(Boolean))
        if (!data.content.length || offset + data.content.length >= data.totalFound) break
      }
      return rows
    }),
  )
  const failed = list.filter((_, i) => results[i].status === "rejected")
  if (failed.length === list.length) throw Error()
  return {
    jobs: results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])),
    at: new Date().toISOString(),
    failed,
  }
}
export async function fullJob(job: Job): Promise<Job> {
  if (!job.market || job.checked || job.source) return job
  try {
    const r = await fetch(
      "/api/market?country=" + job.market + "&board=" + job.board + "&id=" + job.posting,
      { signal: AbortSignal.timeout(10500) },
    )
    if (!r.ok) throw Error()
    const d: any = await r.json()
    return { ...job, ...d }
  } catch {
    if (
      !job.board ||
      !job.posting ||
      !sources[job.market as keyof typeof sources]?.includes(job.board) ||
      !/^\d+$/.test(job.posting)
    )
      return job
    try {
      const item = await readPosting(job.board + "/postings/" + job.posting)
      if (!posting(item, job.board, job.market)) return job
      const desc = details(item)
      return { ...job, desc, checked: !!desc, skills: extract(item.name + " " + desc) }
    } catch {
      return job
    }
  }
}
export function attach(s: { jobs: Job[] }, job: Job) {
  return [job, ...s.jobs.filter((x) => x.id !== job.id)]
}
export function Listings() {
  const { t, s, inspect, update, toast, store } = useApp()
  const [pending, poll] = useState(true)
  const [country, select] = useState("ro"),
    [feed, set] = useState<Feed>(),
    [term, search] = useState(""),
    [city, loc] = useState(""),
    [mode, filter] = useState("tech"),
    [company, pick] = useState(""),
    [sort, order] = useState("mix"),
    [size, limit] = useState(12),
    [refresh, reload] = useState(0),
    [err, error] = useState(false),
    [saving, save] = useState("")
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) reload((v) => v + 1)
    }, 30 * 60000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    let alive = true
    const controller = new AbortController()
    poll(true)
    error(false)
    set((old) => (old?.region === country ? old : undefined))
    const get = async (url: string) => {
      const r = await fetch(url, {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(24500)]),
        cache: refresh ? "reload" : "default",
      })
      if (!r.ok) throw Error()
      const f = (await r.json()) as Feed
      if (!Array.isArray(f.jobs)) throw Error()
      return f
    }
    const names = country === "ro" ? providers : []
    const fallback = Promise.allSettled(
      ["/markets/" + country + ".json", ...(names.length ? ["/markets/ro-extra.json"] : [])].map(get),
    ).then((items) => {
      const good = items.flatMap((i) => (i.status === "fulfilled" ? [i.value] : []))
      const raw = good.flatMap((f) => f.jobs)
      const jobs = merge(raw)
      const at = good[0]?.at
      if (alive && jobs.length) set((old) => old || { jobs, at, cached: true, failed: [], region: country })
      return { jobs: raw, at }
    })
    const sr = get("/api/market?country=" + country).catch(() => {
      if (!alive) throw Error()
      return direct(country)
    })
    const run = async () => {
      const calls = await Promise.allSettled([
        sr,
        ...names.map((n) => get("/api/market?country=ro&provider=" + encodeURIComponent(n))),
      ])
      const backup = await fallback
      if (!alive) return
      const failed: string[] = [],
        times: string[] = []
      let used = false
      const jobs = merge(
        calls.flatMap((result, i) => {
          const source = names[i - 1]
          const cached = backup.jobs.filter((j) => (i === 0 ? !j.source : j.source === source))
          if (result.status === "rejected") {
            failed.push(source || "SmartRecruiters")
            used ||= !!cached.length
            return cached
          }
          const f = result.value
          times.push(f.at)
          failed.push(...f.failed)
          const extra = cached.filter((j) => j.board && f.failed.includes(j.board))
          used ||= !!extra.length
          return [...f.jobs, ...extra]
        }),
      )
      if (!jobs.length && !times.length) error(true)
      else
        set({
          jobs,
          region: country,
          at: times.sort().at(-1) || backup.at,
          failed,
          cached: !times.length,
          backupAt: used ? backup.at : undefined,
        })
      poll(false)
    }
    void run()
    return () => {
      alive = false
      controller.abort()
    }
  }, [country, refresh])
  const [grouped, group] = useState(true)
  const all = useMemo(() => companies(feed?.jobs || []), [feed])
  const employers = useMemo(
    () => [...new Set(all.map((j) => j.company))].sort((a, b) => a.localeCompare(b)),
    [all],
  )
  const results = useMemo(
    () => all.filter((j) => (!company || j.company === company) && relevant(j, term, city, mode)),
    [all, company, term, city, mode],
  )
  const jobs = useMemo(
    () => distribute(grouped && country === "ro" ? groupRomanianJobs(results) : results, sort),
    [results, sort, country, grouped],
  )
  const linked =
    "https://www.linkedin.com/jobs/search/?keywords=" +
    encodeURIComponent(
      [
        company,
        term ||
          (mode === "cyber"
            ? "cybersecurity"
            : mode === "early" || mode === "both"
              ? "junior IT"
              : mode === "all"
                ? ""
                : "software IT"),
      ]
        .filter(Boolean)
        .join(" "),
    ) +
    "&location=" +
    encodeURIComponent([city, countries[country][0]].filter(Boolean).join(", "))
  return (
    <section className="card pad stack">
      <div className="row wrap">
        <div>
          <h2>{t("Explore openings", "Explorează posturile")}</h2>
          <small>
            {country === "ro"
              ? "peviitor.ro · Hipo · DevJob · SmartRecruiters · Greenhouse · Microsoft · Amazon"
              : "SmartRecruiters"}
          </small>
        </div>
        <button className="secondary" disabled={pending} onClick={() => reload((v) => v + 1)}>
          <RefreshCw />
          {pending ? t("Updating…", "Actualizare…") : t("Refresh", "Actualizează")}
        </button>
      </div>
      <div className="filters boardFilters">
        <select
          aria-label="Country"
          value={country}
          onChange={(e) => {
            select(e.target.value)
            pick("")
            filter(e.target.value === "ro" ? "tech" : "all")
            loc("")
            limit(12)
          }}
        >
          {Object.entries(countries).map(([k, v]) => (
            <option key={k} value={k}>
              {v[+store.ro]}
            </option>
          ))}
        </select>
        <label>
          <Search />
          <input
            placeholder={t("Role, company or skill", "Rol, firmă sau tehnologie")}
            value={term}
            onChange={(e) => {
              search(e.target.value)
              limit(12)
            }}
          />
        </label>
        <label>
          <MapPin />
          <input
            placeholder={t("City or county", "Oraș sau județ")}
            value={city}
            onChange={(e) => {
              loc(e.target.value)
              limit(12)
            }}
          />
        </label>
      </div>
      <div className="board-tools">
        <select
          aria-label={t("Employer", "Angajator")}
          value={company}
          onChange={(e) => {
            pick(e.target.value)
            limit(12)
          }}
        >
          <option value="">
            {t("All employers", "Toți angajatorii")} ({employers.length})
          </option>
          {company && !employers.includes(company) && <option>{company}</option>}
          {employers.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label={t("Order", "Ordonare")}
          value={sort}
          onChange={(e) => {
            order(e.target.value)
            limit(12)
          }}
        >
          <option value="mix">{t("Different employers first", "Angajatori diferiți întâi")}</option>
          <option value="date">{t("Newest first", "Cele mai recente")}</option>
          <option value="early">{t("Early career first", "Începători întâi")}</option>
        </select>
        <a className="secondary" target="_blank" rel="noopener noreferrer" href={linked}>
          {t("Search LinkedIn", "Caută și pe LinkedIn")} <ExternalLink size={16} />
        </a>
      </div>
      <div className="pills">
        {["all", "early", "tech", "both", "remote", "cyber", "hybrid"].map((k, i) => (
          <button
            key={k}
            className={mode === k ? "chosen" : ""}
            onClick={() => {
              filter(k)
              limit(12)
            }}
          >
            {
              [
                t("All roles", "Toate"),
                t("Intern & junior", "Stagii și juniori"),
                t("Tech & engineering", "IT și inginerie"),
                t("Early career in tech", "Începători în IT"),
                "Remote",
                "Cybersecurity",
                t("Hybrid", "Hibrid"),
              ][i]
            }
          </button>
        ))}
      </div>
      {feed ? (
        <>
          <div className="row wrap">
            <b>
              {jobs.length} {t("results", "rezultate")} · {new Set(jobs.map((j) => j.company)).size}{" "}
              {t("employers", "angajatori")}
            </b>
            {country === "ro" && (
              <button
                className="link"
                aria-pressed={grouped}
                onClick={() => {
                  group((v) => !v)
                  limit(12)
                }}
              >
                {grouped
                  ? t("Show all listings", "Vezi toate anunțurile") + " (" + results.length + ")"
                  : t("Group similar listings", "Grupează posturile similare")}
              </button>
            )}
            <small>
              {feed.cached ? t("Offline snapshot", "Copie de rezervă") : t("Updated", "Actualizat")} ·{" "}
              {new Date(feed.at).toLocaleString(store.ro ? "ro-RO" : "en-GB")}
            </small>
          </div>
          {(feed.cached || feed.failed?.length > 0) && (
            <p className="note">
              {feed.cached
                ? pending
                  ? t(
                      "Updating listings. Showing the saved copy until results arrive.",
                      "Actualizez anunțurile. Până atunci vezi copia salvată.",
                    )
                  : t(
                      "Live feed unavailable. Check the original posting before applying.",
                      "Sursa live nu răspunde. Verifică pe site-ul angajatorului dacă rolul este activ.",
                    )
                : t("Some feeds could not be refreshed. ", "Unele surse nu au răspuns. ") +
                  feed.failed.join(", ")}
              {feed.backupAt &&
                !feed.cached &&
                " · " +
                  t("Saved listings from ", "Anunțuri păstrate din ") +
                  new Date(feed.backupAt).toLocaleDateString(store.ro ? "ro-RO" : "en-GB")}
            </p>
          )}
          <div>
            {jobs.slice(0, size).map((j) => {
              const saved = s.saved.includes(j.id),
                existing = s.jobs.find((a) => a.id === j.id),
                job = existing?.checked
                  ? { ...existing, otherPostings: j.otherPostings }
                  : { ...j, skills: extract(j.title + " " + (j.keywords || "")) }
              return (
                <div key={j.id} className="job liveRow">
                  <button className="jobinside" onClick={() => inspect(job)}>
                    <span className="company">{j.company.slice(0, 2).toUpperCase()}</span>
                    <div className="grow">
                      <b>{j.title}</b>
                      <small>
                        {j.company} · {j.location}
                      </small>
                      <small>
                        {j.source || "SmartRecruiters"} · {j.date}{" "}
                        {j.early && " · " + t("Early career", "Începători")}
                        {!!j.otherPostings?.length &&
                          " · " + (1 + j.otherPostings.length) + t(" links", " linkuri")}
                      </small>
                    </div>
                    <span className="tag green">
                      {job.checked && job.skills.length ? match(s, job).score + "%" : t("Details", "Detalii")}
                    </span>
                  </button>
                  <a
                    className="apply-direct"
                    aria-label={t("Apply", "Aplică") + " · " + j.company + " · " + j.title}
                    title={t("View job posting", "Vezi anunțul")}
                    target="_blank"
                    rel="noopener noreferrer"
                    href={j.link}
                  >
                    <span>{t("Apply", "Aplică")}</span>
                    <ExternalLink size={16} />
                  </a>
                  <button
                    className={"icon " + (saved ? "saved" : "")}
                    aria-label={saved ? "Unsave" : "Save job"}
                    disabled={!!saving}
                    onClick={async () => {
                      if (saved) {
                        update({ saved: s.saved.filter((x) => x !== j.id) })
                        return
                      }
                      if (!existing && s.jobs.length >= 100) {
                        toast(t("Remove a tracked role first", "Elimină un job urmărit"))
                        return
                      }
                      save(j.id)
                      const full = await fullJob(job)
                      save("")
                      update({ jobs: attach(s, full), saved: [...s.saved, j.id] })
                      toast(t("Saved to My jobs", "Salvat în Joburile mele"))
                    }}
                  >
                    <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
                  </button>
                </div>
              )
            })}
            {!jobs.length && (
              <p className="empty">
                {t("Try a different city or filter.", "Încearcă alt oraș sau alt filtru.")}
              </p>
            )}
          </div>
          {jobs.length > size && (
            <button className="secondary" onClick={() => limit(size + 20)}>
              {t("Show more", "Arată mai multe")}
            </button>
          )}
          <small>
            {t(
              "Refreshes every 30 minutes while open. Dates come from sources and may reflect a reindex. Confirm availability on the listing. LinkedIn opens a separate search.",
              "Actualizare la 30 de minute cât timp pagina e vizibilă. Datele pot reflecta reindexarea. Verifică disponibilitatea în anunț. LinkedIn deschide o căutare separată.",
            )}
          </small>
        </>
      ) : err ? (
        <p className="error">{t("No feed available. Try again.", "Sursa este indisponibilă. Reîncearcă.")}</p>
      ) : (
        <progress className="loading" />
      )}
    </section>
  )
}
