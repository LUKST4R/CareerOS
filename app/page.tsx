"use client"
import React, { useEffect, useRef, useState } from "react"
import {
  House,
  FileText,
  BriefcaseBusiness,
  FolderKanban,
  Settings,
  PanelLeft,
  Search,
  ChevronDown,
  ChevronRight,
  Globe,
  Check,
  BookOpenCheck,
  LogIn,
  LogOut,
} from "lucide-react"
import { initial, metrics, record } from "../src/core"
import type { Store, T, Student, Job } from "../src/core"
import { Ctx, Dialog, Git } from "../src/context"
import { Welcome } from "../src/welcome"
import { Jobs, JobDetail } from "../src/jobs"
import { Maker } from "../src/maker"
import { Catalogue } from "../src/catalogue"
import { jsonHeaders, setTag, userTag } from "../src/session"
import { GitHub, Projects } from "../src/portfolio"
import { Profile } from "../src/profile"
const routes: Record<string, React.ComponentType> = {
  home: Welcome,
  cv: Maker,
  github: GitHub,
  jobs: Jobs,
  projects: Projects,
  utcn: Catalogue,
  settings: Profile,
}

export default function App() {
  const [isAdmin, admin] = useState(false),
    [login, url] = useState("/signin-with-chatgpt?return_to=%2F")
  const [store, setStore] = useState<Store>(initial),
    [page, setPage] = useState("home"),
    [arg, setArg] = useState(""),
    [id, bump] = useState(0),
    [pop, modal] = useState(""),
    [q, search] = useState(""),
    [notice, toast] = useState(""),
    [menu, toggle] = useState(false),
    [collapse, fold] = useState(false),
    [cloud, status] = useState("loading"),
    [job, inspect] = useState<Job | null>(null)
  const rev = useRef(-1),
    waiting = useRef<Store | null>(null),
    saving = useRef(false),
    current = useRef(store),
    busy = useRef(false)
  const { ro, demo } = store,
    s = demo ? store.sample : store.personal,
    p = s.profile
  const t: T = (a, b) => (ro ? b : a)
  const titles: Record<string, string> = {
    home: t("Home", "Acasă"),
    cv: "CV Maker",
    github: t("Publish to GitHub", "Publică pe GitHub"),
    jobs: t("Job matches", "Joburi"),
    projects: t("Projects", "Proiecte"),
    utcn: t("UTCN exams", "Grile UTCN"),
    settings: t("Settings", "Setări"),
  }
  const icons: Record<string, any> = {
    home: House,
    cv: FileText,
    github: Git,
    jobs: BriefcaseBusiness,
    projects: FolderKanban,
    utcn: BookOpenCheck,
    settings: Settings,
  }
  function go(next: string, x = "") {
    inspect(null)
    modal("")
    toggle(false)
    search("")
    setPage(next)
    setArg(x)
    bump((i) => i + 1)
    window.scrollTo(0, 0)
  }
  async function push() {
    if (saving.current || !waiting.current || rev.current < 0) return
    saving.current = true
    try {
      while (waiting.current) {
        const data = waiting.current
        waiting.current = null
        const res = await fetch("/api/state", {
          method: "PUT",
          headers: jsonHeaders(),
          keepalive: false,
          body: JSON.stringify({ data, version: rev.current }),
        })
        if (!res.ok) {
          if (res.status === 403) {
            location.reload()
            return
          }
          status(res.status === 409 ? "conflict" : "error")
          rev.current = -1
          break
        }
        rev.current = ((await res.json()) as any).version
        status("online")
      }
    } catch {
      status("error")
      rev.current = -1
    } finally {
      saving.current = false
    }
  }
  function save(patch: Partial<Store>) {
    const data = { ...current.current, ...patch }
    if (cloud !== "guest" && new TextEncoder().encode(JSON.stringify(data)).length > 1650000) {
      toast(
        t(
          "Storage full. Remove large materials before saving.",
          "Spațiu plin. Elimină materiale de dimensiuni mari înainte de salvare.",
        ),
      )
      return
    }
    current.current = data

    setStore(data)
    if (cloud === "guest" || cloud === "loading") return
    waiting.current = data
    void push()
  }
  function update(patch: Partial<Student>) {
    const k = current.current.demo ? "sample" : "personal"
    save({ [k]: record(current.current[k], patch) })
  }
  useEffect(() => {
    let alive = true
    setTag("")
    fetch("/api/state", { cache: "no-store", signal: AbortSignal.timeout(12000) })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const a: any = await r.json()
        if (!alive) return
        const query = new URLSearchParams(location.search)
        const result = query.get("github")
        const view = query.get("view")
        const examView = view === "utcn" || view === "exam" || view === "grades"
        if (examView || view === "jobs") {
          setPage(examView ? "utcn" : "jobs")
          setArg(
            view === "grades"
              ? "grades"
              : view === "exam"
                ? "CALC-2-16"
                : view === "utcn"
                  ? query.get("materie") || ""
                  : "",
          )
        }
        if (a.guest) {
          current.current = { ...current.current, demo: false }
          setStore(current.current)
          status("guest")
          if (result) {
            setPage("github")
            setArg(result)
            url(
              "/signin-with-chatgpt?return_to=%2F%3Fgithub%3D" +
                (result === "careeros" ? "careeros" : "welcome"),
            )
          } else if (examView || view === "jobs") url("/signin-with-chatgpt?return_to=%2F%3Fview%3D" + view)
          else url(a.signin)
          return
        }
        if (!a.tag) throw Error()
        setTag(a.tag)
        url(a.signout)
        admin(a.admin)
        const data: Store = a.data || { ...initial(), demo: false }
        current.current = data
        setStore(data)
        rev.current = a.version
        status("online")
        if (result) {
          window.history.replaceState(null, "", location.pathname)
          setPage("github")
          setArg(result)
        }
      })
      .catch(() => {
        if (alive) status("offline")
      })
    const refresh = async () => {
      if (!userTag || busy.current || document.hidden) return
      busy.current = true
      try {
        const r = await fetch("/api/state?identity=1", { cache: "no-store" })
        const d: any = await r.json()
        if (alive && d.tag !== userTag) location.reload()
      } catch {
      } finally {
        busy.current = false
      }
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) location.reload()
    }
    document.addEventListener("visibilitychange", refresh)
    window.addEventListener("pageshow", restore)
    window.addEventListener("focus", refresh)
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {})
    return () => {
      alive = false
      document.removeEventListener("visibilitychange", refresh)
      window.removeEventListener("pageshow", restore)
      window.removeEventListener("focus", refresh)
    }
  }, [])
  useEffect(() => {
    document.documentElement.lang = ro ? "ro" : "en"
  }, [ro])
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (!document.querySelector("dialog")) modal("search")
      }
      if (e.key === "Escape") toggle(false)
    }
    window.addEventListener("keydown", keys)
    return () => window.removeEventListener("keydown", keys)
  }, [])
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => toast(""), 3300)
    return () => clearTimeout(id)
  }, [notice])
  function nav(k: string) {
    const Icon = icons[k]
    return (
      <button
        key={k}
        className={"nav " + (page === k ? "active" : "")}
        onClick={() => go(k)}
        title={titles[k]}
      >
        <Icon size={20} />
        <span>{titles[k]}</span>
        {k === "jobs" && !demo && s.jobs.length > 0 && <b>{metrics(s).count}</b>}
      </button>
    )
  }
  if (cloud === "loading" || cloud === "offline")
    return (
      <div className="boot">
        <img width={44} alt="" src="/favicon.svg" />
        <h2>CareerOS</h2>
        {cloud === "offline" ? (
          <>
            <p>Could not load your workspace. / Nu s-a putut încărca profilul.</p>
            <button className="primary" onClick={() => location.reload()}>
              Retry · Reîncearcă
            </button>
          </>
        ) : (
          <progress />
        )}
      </div>
    )
  const guest = cloud === "guest"
  const View = routes[page] || Welcome
  return (
    <Ctx.Provider
      value={{ s, t, go, save, update, store, toast, modal, page, arg, cloud, inspect, isAdmin, login }}
    >
      <div className={"shell " + (menu ? "show " : "") + (collapse ? "fold" : "")}>
        {menu && <div className="shade" onClick={() => toggle(false)} />}
        <aside>
          <button className="brand" onClick={() => go("home")}>
            <img src="/favicon.svg" width={33} height={35} alt="" />
            <span>
              Career<span>OS</span>
            </span>
          </button>
          <nav>
            <small>{t("Workspace", "Spațiu de lucru")}</small>
            {["home", "utcn", "cv", "projects", "github", "jobs"].map(nav)}
          </nav>
          <div className="sidebottom">{nav("settings")}</div>
        </aside>
        <div className="workspace">
          <header className="top">
            <div className="flex top-left">
              <button
                className="icon"
                aria-label="Menu"
                onClick={() => (innerWidth <= 900 ? toggle(true) : fold(!collapse))}
              >
                <PanelLeft size={20} />
              </button>
              <span className="divider" />
              <b>{titles[page]}</b>
              {demo && (
                <button className="demo" onClick={() => modal("demo")}>
                  Demo
                </button>
              )}
            </div>
            <div className="flex tools">
              <button className="search" onClick={() => modal("search")} aria-label="Search">
                <Search size={17} />
                <span>{t("Search...", "Caută...")}</span>
                <kbd>Ctrl K</kbd>
              </button>
              <span className="divider" />
              {guest && (
                <a href={login} target="_top" className="primary sign">
                  <LogIn />
                  {t("Sign in", "Intră în cont")}
                </a>
              )}
              <button className="user" aria-label="Account" onClick={() => modal("user")}>
                <span className="avatar">
                  {(p.name.trim() || t("Guest", "Vizitator"))
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((x) => x[0])
                    .join("")
                    .toUpperCase()}
                </span>
                {!guest && <span>{p.name}</span>}
                <ChevronDown size={16} />
              </button>
            </div>
          </header>
          <main data-account={guest ? "guest" : "member"}>
            {["error", "conflict"].includes(cloud) && (
              <p className="error">
                {cloud === "conflict"
                  ? t(
                      "Sync conflict. Reload for the version saved from another tab.",
                      "Conflict de sincronizare. Reîncarcă pentru versiunea din celălalt tab.",
                    )
                  : t(
                      "Sync unavailable. Check your connection before leaving.",
                      "Sincronizare indisponibilă. Verifică internetul.",
                    )}
              </p>
            )}
            {guest && page !== "home" && (
              <div className="guest-note">
                {t(
                  "Guest mode. Changes last until you reload.",
                  "Mod vizitator. Modificările dispar la reîncărcare.",
                )}{" "}
                <a href={login} target="_top">
                  {t("Sign in to save progress", "Intră în cont pentru a salva progresul")}
                </a>
              </div>
            )}
            <View key={id} />
          </main>
        </div>
      </div>
      {notice && (
        <div role="status" className="toast">
          <Check size={18} />
          {notice}
        </div>
      )}
      {job && <JobDetail job={job} close={() => inspect(null)} />}
      {pop === "search" && (
        <Dialog title={t("Search CareerOS", "Caută în CareerOS")} close={() => modal("")}>
          <input
            autoFocus
            value={q}
            placeholder={t("Pages, companies, projects…", "Pagini, companii, proiecte…")}
            onChange={(e) => search(e.target.value)}
          />
          <div className="results">
            {[
              { name: t("Grade calculator", "Calculator de medii"), click: () => go("utcn", "grades") },
              ...Object.keys(titles).map((k) => ({ name: titles[k], click: () => go(k) })),
              ...s.repos.map((r) => ({ name: r.name, click: () => go("projects", r.source || r.name) })),
              ...s.jobs.map((j) => ({
                name: j.company + " · " + j.title,
                click: () => {
                  modal("")
                  inspect(j)
                },
              })),
            ]
              .filter((a) => a.name.toLowerCase().includes(q.toLowerCase()))
              .map((a, i) => (
                <button key={i} onClick={a.click}>
                  {a.name}
                  <ChevronRight size={16} />
                </button>
              ))}
            <p className="none">{t("No results", "Niciun rezultat")}</p>
          </div>
        </Dialog>
      )}
      {(pop === "user" || pop === "demo") && (
        <Dialog
          title={pop === "user" ? p.name || t("Account", "Cont") : t("Demo profile", "Profil demo")}
          close={() => modal("")}
        >
          <div className="stack">
            {demo && (
              <p>
                {t(
                  "This profile uses example data. Switch to your personal profile for your own grades and projects.",
                  "Profilul demo folosește date de exemplu. Alege profilul personal pentru notele și proiectele tale.",
                )}
              </p>
            )}
            <a className="secondary" target="_top" href={login}>
              {guest ? <LogIn /> : <LogOut />}
              {guest ? t("Sign in with ChatGPT", "Autentificare prin ChatGPT") : t("Sign out", "Deconectare")}
            </a>
            <button
              className="primary"
              onClick={() => {
                if (demo && !store.personal.profile.school) go("settings", "start")
                else {
                  save({ demo: !demo })
                  go("home")
                }
              }}
            >
              {demo
                ? guest
                  ? t("Try a temporary profile", "Încearcă un profil temporar")
                  : t("Use my profile", "Folosește profilul meu")
                : t("Explore demo", "Explorează exemplul")}
            </button>
            <button
              className="secondary"
              onClick={() => {
                save({ ro: !ro })
                modal("")
              }}
            >
              <Globe />
              {ro ? "Switch to English" : "Schimbă în română"}
            </button>
            <button className="secondary" onClick={() => go("settings")}>
              <Settings />
              {titles.settings}
            </button>
          </div>
        </Dialog>
      )}
    </Ctx.Provider>
  )
}
