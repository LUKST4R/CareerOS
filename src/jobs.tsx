import { Listings, fullJob, attach } from "./listings"
import React, { useEffect, useState } from "react"
import { Bookmark, Search, Plus, RefreshCw, MapPin, Check, Building2 } from "lucide-react"
import type { Job } from "./core"
import { ranked, match, verified, extract, today, topicVector, similarity } from "./core"
import { Dialog, Page, Tags, Bar, useApp } from "./context"
function Logo({ j }: { j: Job }) {
  const c = j.company
  return (
    <span className="company">
      {c === "Google" ? (
        <svg viewBox="0 0 24 24" width="25">
          <path
            fill="#4285F4"
            d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.34v2.76h3.55c2.08-1.91 3.31-4.74 3.31-8.11Z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.55-2.76c-.98.66-2.23 1.05-3.73 1.05-2.86 0-5.29-1.93-6.16-4.53H2.17v2.84A11 11 0 0 0 12 23Z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.1A6.61 6.61 0 0 1 5.5 12c0-.73.12-1.44.34-2.1V7.06H2.17A11 11 0 0 0 1 12c0 1.78.43 3.46 1.17 4.94Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.83 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"
          />
        </svg>
      ) : c === "Microsoft" ? (
        <svg viewBox="0 0 21 21" width="22">
          {["#f35325", "#81bc06", "#05a6f0", "#ffba08"].map((f, i) => (
            <rect key={f} x={(i % 2) * 11} y={Math.floor(i / 2) * 11} width="10" height="10" fill={f} />
          ))}
        </svg>
      ) : c === "Amazon" ? (
        <svg width="29" viewBox="0 0 32 32">
          <text fontSize="31" fontFamily="Georgia,serif" fontWeight="bold" x="7" y="21">
            a
          </text>
          <path d="M3 23Q15 33 28 23" stroke="#f90" strokeWidth="2.6" fill="none" />
          <path d="M24 22l6-1-2 6" fill="#f90" />
        </svg>
      ) : c === "Bosch" ? (
        <b style={{ color: "#dc1527", fontSize: 12 }}>BOSCH</b>
      ) : (
        c.slice(0, 1)
      )}
    </span>
  )
}
export function Rows({ jobs, small = false }: { jobs: ReturnType<typeof ranked>; small?: boolean }) {
  const { inspect, s, update, t, toast } = useApp()
  return (
    <div className="jobrows">
      {jobs.map((j) => {
        const saved = s.saved.includes(j.id)
        return (
          <div className="job" key={j.id}>
            <button className="jobinside" onClick={() => inspect(j)}>
              <Logo j={j} />
              <div className="grow">
                <b>{j.title}</b>
                <small>
                  {j.company} <span>·</span> {j.location}{" "}
                  {s.applied.includes(j.id) && " · ✓ " + t("Applied", "Aplicat")}
                </small>
                {!small && <small>{j.sample ? t("Demo listing", "Anunț demo") : j.date}</small>}
              </div>
              <span className={"tag " + (j.score >= 70 ? "green" : "")}>
                {j.market && (!j.checked || !j.skills.length)
                  ? t("Details", "Detalii")
                  : j.score + "% " + t("match", "potrivire")}
              </span>
            </button>
            <button
              className={"icon " + (saved ? "saved" : "")}
              aria-label={saved ? t("Unsave", "Elimină din salvate") : t("Save job", "Salvează")}
              onClick={() => {
                update({ saved: saved ? s.saved.filter((a) => a !== j.id) : [...s.saved, j.id] })
                toast(
                  saved ? t("Removed from saved jobs", "Eliminat din salvate") : t("Job saved", "Job salvat"),
                )
              }}
            >
              <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
export function JobDetail({ job: input, close }: { job: Job; close: () => void }) {
  const [j, setJob] = useState(input),
    [loading, wait] = useState(!!input.market && !input.checked)
  useEffect(() => {
    let active = true
    if (loading)
      fullJob(input).then((item) => {
        if (active) {
          setJob(item)
          wait(false)
        }
      })
    return () => {
      active = false
    }
  }, [input])
  const { s, t, go, update, toast } = useApp(),
    [extra, set] = useState<string[]>([]),
    m = match(s, j, extra),
    base = match(s, j),
    sent = s.applied.includes(j.id)
  return (
    <Dialog title={j.title} close={close}>
      <div className="stack">
        <div className="flex">
          <Logo j={j} />
          <div>
            <b>{j.company}</b>
            <small>
              {j.location}
              {j.sample ? " · " + t("Fictional listing", "Exemplu fictiv") : ""}
            </small>
          </div>
        </div>
        {j.market && (
          <div className="row wrap">
            <small>
              {j.source || "SmartRecruiters"} · {j.date}
            </small>
            <a className="primary" href={j.link} target="_blank" rel="noopener noreferrer">
              {t("View & apply", "Vezi și aplică")}
            </a>
          </div>
        )}
        {!!j.otherPostings?.length && (
          <details>
            <summary>
              {t("Other listings for this role", "Alte anunțuri pentru acest post")} ({j.otherPostings.length}
              )
            </summary>
            {j.otherPostings.map((item) => (
              <p key={item.link}>
                <a className="link" href={item.link} target="_blank" rel="noopener noreferrer">
                  {item.source} · {item.location} · {item.date} ↗
                </a>
              </p>
            ))}
          </details>
        )}
        {loading ? (
          <progress />
        ) : j.market && (!j.checked || !j.skills.length) ? (
          <p>
            {t(
              "No reliable skill score available. Check the employer listing.",
              "Scor indisponibil. Verifică cerințele la angajator.",
            )}
          </p>
        ) : (
          <>
            <h2>
              {m.score}% {t("match", "potrivire")} {extra.length > 0 && " · " + t("Simulation", "Simulare")}
            </h2>
            <Bar val={m.score} />
            <p>
              {t(
                "Skills contribute up to 74 points. Projects, education, location, company preferences and role fit contribute 26. This measures fit, not your odds of being hired.",
                "Competențele aduc până la 74 de puncte. Proiectele, educația, locația, companiile preferate și rolul aduc 26. Scorul arată compatibilitatea cu cerințele.",
              )}
            </p>
            <strong>{t("Verified requirements", "Cerințe demonstrate")}</strong>
            {j.skills.length > base.missing.length ? (
              <Tags items={j.skills.filter((k) => !base.missing.includes(k))} good={verified(s)} />
            ) : (
              <p>—</p>
            )}
            {base.missing.length > 0 && (
              <>
                <strong>{t("Simulate new skills", "Simulează noi competențe")}</strong>
                <p>
                  {t(
                    "Select skills to preview the effect on your match.",
                    "Selectează competențe pentru a vedea efectul asupra scorului.",
                  )}
                </p>
                <div className="tags">
                  {base.missing.map((k) => (
                    <button
                      key={k}
                      className={"secondary " + (extra.includes(k) ? "selected" : "")}
                      onClick={() => set(extra.includes(k) ? extra.filter((x) => x !== k) : [...extra, k])}
                    >
                      {extra.includes(k) ? <Check /> : <Plus />}
                      {k}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        {j.desc && (
          <details>
            <summary>{t("Job description", "Descrierea jobului")}</summary>
            <p className="pre">{j.desc}</p>
          </details>
        )}
        <div className="buttons">
          <button
            className="primary"
            onClick={() => {
              if (!s.jobs.some((a) => a.id === j.id) && s.jobs.length >= 100) {
                toast(t("Remove a job first", "Elimină un job"))
                return
              }
              update({ target: j.id, jobs: attach(s, j) })
              go("cv", j.id)
            }}
          >
            {t("Tailor CV", "Adaptează CV-ul")}
          </button>
          {!j.market && j.link && /^https:\/\//.test(j.link) && (
            <a target="_blank" rel="noopener noreferrer" className="secondary" href={j.link}>
              {t("Original posting", "Anunț original")}
            </a>
          )}
          <button
            className="secondary"
            onClick={() =>
              update({
                jobs: attach(s, j),
                applied: sent ? s.applied.filter((a) => a !== j.id) : [...s.applied, j.id],
              })
            }
          >
            {sent ? "✓ " + t("Applied", "Aplicat") : t("Mark applied", "Marchează aplicat")}
          </button>
          {!j.sample && s.jobs.some((a) => a.id === j.id) && (
            <button
              className="secondary"
              onClick={() => {
                if (confirm(t("Remove this job from your list?", "Elimini anunțul din listă?"))) {
                  update({
                    jobs: s.jobs.filter((a) => a.id !== j.id),
                    saved: s.saved.filter((x) => x !== j.id),
                    applied: s.applied.filter((x) => x !== j.id),
                    target: s.target === j.id ? "" : s.target,
                  })
                  close()
                }
              }}
            >
              {t("Remove listing", "Elimină anunț")}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  )
}
export function Jobs() {
  const { s, update, t, arg, toast } = useApp(),
    [open, set] = useState(arg),
    [q, setQ] = useState(""),
    [loc, setLoc] = useState(""),
    [tab, setTab] = useState(0),
    [busy, wait] = useState(false),
    [err, error] = useState("")
  const [live, browse] = useState(!arg)
  const [order, sort] = useState<Record<string, number> | null>(null)
  async function related() {
    if (order) {
      sort(null)
      return
    }
    const query = topicVector(q || s.profile.goal + " " + s.profile.interests + " " + verified(s).join(" "))
    if (!query.some(Boolean)) {
      toast(t("Try a topic like backend or embedded.", "Încearcă un subiect precum backend sau embedded."))
      return
    }
    const jobs = Object.fromEntries(
      s.jobs.map((j) => [j.id, topicVector(j.title + " " + j.skills.join(" ") + " " + j.desc)]),
    )
    const local = Object.fromEntries(Object.entries(jobs).map(([k, v]) => [k, similarity(query, v)]))
    sort(local)
    if (process.env.NEXT_PUBLIC_LOCAL_EDITION === "yes") {
      try {
        const res = await fetch("/api/similar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobs, query }),
        })
        if (res.ok) sort((await res.json()) as Record<string, number>)
      } catch {}
    }
  }
  const list = ranked(s).filter(
    (j) =>
      (order
        ? true
        : (j.company + " " + j.title + " " + j.skills.join(" ")).toLowerCase().includes(q.toLowerCase())) &&
      j.location.toLowerCase().includes(loc.toLowerCase()) &&
      (!tab || (tab === 1 ? s.saved : s.applied).includes(j.id)),
  )
  if (order) list.sort((a, b) => (order[b.id] || 0) - (order[a.id] || 0))
  function insert(items: Job[]) {
    if (!items.length) {
      error(t("No entry-level positions on this board.", "Niciun post pentru începători aici."))
      return
    }
    const jobs = [...items, ...s.jobs.filter((j) => !items.some((n) => n.id === j.id))]
    if (jobs.length > 100) {
      error(
        t("Limit of 100 jobs. Remove older listings first.", "Limita este 100. Elimină anunțuri mai vechi."),
      )
      return
    }
    browse(false)
    update({ jobs })
    sort(null)
    set("")
    setQ("")
    setLoc("")
    setTab(0)
    toast(items.length + t(" jobs added or updated", " joburi adăugate sau actualizate"))
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    error("")
    if (open === "sync") {
      try {
        wait(true)
        const r = await fetch("/api/jobs?board=" + encodeURIComponent(d.board.trim()))
        if (!r.ok) throw Error()
        const a: any = await r.json()
        insert(a.map((j: Job) => ({ ...j, skills: extract(j.title + " " + j.desc), date: today() })))
      } catch {
        error(
          t(
            "Could not load this Greenhouse board. Check its ID or paste a posting.",
            "Nu am putut încărca lista Greenhouse. Verifică ID-ul sau copiază anunțul.",
          ),
        )
      } finally {
        wait(false)
      }
    } else {
      const skills = extract(d.desc + " " + d.title)
      if (!skills.length)
        return error(
          t(
            "Include specific skills such as C++, Git or SQL.",
            "Include tehnologii precum C++, Git sau SQL.",
          ),
        )
      insert([
        {
          ...d,
          title: d.title,
          company: d.company,
          location: d.location,
          desc: d.desc,
          date: today(),
          id: crypto.randomUUID(),
          skills,
        },
      ])
    }
  }
  return (
    <Page
      title={live ? t("Job search", "Caută joburi") : t("Job matches", "Joburi compatibile")}
      desc={
        live
          ? t(
              "Explore employers across Romania and abroad. Open a posting to apply.",
              "Găsește posturi din toată România și din alte țări. Aplică direct din anunț.",
            )
          : t(
              "Ranked by evidence, preferences and role requirements.",
              "În ordinea compatibilității cu profilul tău.",
            )
      }
      action={
        <div className="buttons">
          <button
            className="secondary"
            onClick={() => {
              error("")
              set("sync")
            }}
          >
            <RefreshCw />
            {t("Import jobs", "Importă")}
          </button>
          <button
            className="primary"
            onClick={() => {
              error("")
              set("new")
            }}
          >
            <Plus />
            {t("Add job", "Adaugă job")}
          </button>
        </div>
      }
    >
      <div className="pills sections">
        <button onClick={() => browse(true)} className={live ? "chosen" : ""}>
          {t("Live jobs", "Anunțuri reale")}
        </button>
        <button onClick={() => browse(false)} className={!live ? "chosen" : ""}>
          {t("My jobs", "Joburile mele")} · {s.jobs.length}
        </button>
      </div>
      {live ? (
        <Listings />
      ) : (
        <section className="card pad">
          <div className="filters">
            <label>
              <Search />
              <input
                placeholder={t("Role, company or skill", "Rol, companie sau competență")}
                value={q}
                onChange={(e) => {
                  sort(null)
                  setQ(e.target.value)
                }}
              />
            </label>
            <label>
              <MapPin />
              <input
                placeholder={t("Location or remote", "Locație sau remote")}
                value={loc}
                onChange={(e) => setLoc(e.target.value)}
              />
            </label>
          </div>
          <div className="tabs">
            {[t("All jobs", "Toate"), t("Saved", "Salvate"), t("Applied", "Aplicate")].map((x, i) => (
              <button className={tab === i ? "active" : ""} key={x} onClick={() => setTab(i)}>
                {x} {i === 1 ? s.saved.length : i === 2 ? s.applied.length : s.jobs.length}
              </button>
            ))}
            <button style={{ marginLeft: "auto" }} onClick={related} className={order ? "active" : ""}>
              {order ? t("Sort by match", "Sortează după scor") : t("Related topics", "Teme similare")}
            </button>
          </div>
          {order && (
            <small style={{ marginTop: 12 }}>
              {t(
                "Sorted by topic similarity. Percentages still measure your skill and profile fit.",
                "Ordine după similaritatea tematică. Procentele indică potrivirea cu profilul.",
              )}
            </small>
          )}
          {list.length ? (
            <Rows jobs={list} />
          ) : (
            <div className="empty">
              <Building2 />
              <p>
                {t(
                  "No matching jobs. Add a listing or change your filters.",
                  "Niciun rezultat. Adaugă un anunț sau schimbă filtrele.",
                )}
              </p>
            </div>
          )}
        </section>
      )}
      {open && (
        <Dialog
          close={() => set("")}
          title={
            open === "sync"
              ? t("Import from Greenhouse", "Import din Greenhouse")
              : t("Add a job", "Adaugă un job")
          }
        >
          <form className="stack" onSubmit={submit}>
            {open === "sync" ? (
              <>
                <p>
                  {t(
                    "Enter the organization slug from its public Greenhouse job board. Imports up to 40 early-career positions. Repeat to refresh.",
                    "Introdu identificatorul companiei de pe Greenhouse. Importă până la 40 de roluri pentru începători. Repetă pentru actualizare.",
                  )}
                </p>
                <label>
                  Greenhouse ID
                  <input name="board" placeholder="stripe" pattern={"[a-zA-Z0-9_\\-]+"} required />
                </label>
              </>
            ) : (
              <>
                {["company", "title", "location", "link"].map((k, i) => (
                  <label key={k}>
                    {
                      [
                        t("Company", "Companie"),
                        t("Role", "Rol"),
                        t("Location", "Locație"),
                        t("Posting link (optional)", "Link opțional"),
                      ][i]
                    }
                    <input
                      name={k}
                      type={i === 3 ? "url" : "text"}
                      maxLength={i === 3 ? 500 : 100}
                      required={i !== 3}
                    />
                  </label>
                ))}
                <label>
                  {t("Description & skills", "Descriere și competențe")}
                  <textarea name="desc" required rows={6} maxLength={4500} />
                </label>
              </>
            )}
            {err && <p className="error">{err}</p>}
            <button disabled={busy} className="primary">
              {busy ? "…" : t("Calculate matches", "Calculează scorurile")}
            </button>
          </form>
        </Dialog>
      )}
    </Page>
  )
}
