import { useEffect, useState } from "react"
import {
  Star,
  BookOpen,
  RefreshCw,
  Search,
  ExternalLink,
  FolderGit2,
  LockKeyhole,
  FileText,
  GitFork,
  CodeXml,
} from "lucide-react"
import { useApp, Page, Tags, Dialog, Git } from "./context"
import { recommend } from "./learning"
import { verified } from "./core"
import { Bar, Item } from "./context"
import { FolderKanban } from "lucide-react"
import { gitName } from "./analysis"
import { examplesFromTree, loginName, repoName } from "./gitpolicy"
import { feedback, useConnection } from "./gitaccount"
import { callGit } from "./direct"
import { explain, summary } from "./explain"
type Repository = {
  name: string
  description: string | null
  language: string | null
  topics?: string[]
  pushed_at: string
  stargazers_count: number
  private: boolean
  fork: boolean
  archived?: boolean
}
type Details = {
  examples?: { path: string; body: string }[]
  files: string[]
  readme: string
  langs: Record<string, number>
  truncated?: boolean
}
const handle = (v: string) =>
  gitName(v)
    .replace(/^github\.com\//i, "")
    .split("/")[0]
    .replace(/^@/, "")
function decode(doc: string) {
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(doc), (v) => v.charCodeAt(0)))
  } catch {
    return ""
  }
}
async function request(path: string) {
  const r = await fetch("https://api.github.com/" + path, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(14500),
  })
  if (!r.ok)
    throw Error(r.status === 404 ? "missing" : r.status === 403 || r.status === 429 ? "rate" : "request")
  return (await r.json()) as any
}
async function getDetails(login: string, repo: string, connected: boolean): Promise<Details> {
  if (connected) {
    const data = await callGit("detail", { login, repo })
    return { ...data, readme: decode(data.readme) }
  }
  const url = "repos/" + login + "/" + repo
  const [tree, doc, langs] = await Promise.all([
    request(url + "/git/trees/HEAD?recursive=1").catch(() => null),
    request(url + "/readme").catch(() => null),
    request(url + "/languages").catch(() => ({})),
  ])
  if (!tree && !doc) throw Error("empty")
  const paths = tree?.tree?.filter((v: any) => v.type === "blob").map((v: any) => v.path) || []
  return {
    examples: await examplesFromTree(tree?.tree?.slice(0, 2500) || [], (sha) =>
      request(url + "/git/blobs/" + sha),
    ),
    files: paths.slice(0, 2500),
    truncated: !!tree?.truncated || paths.length > 2500,
    readme: decode(doc?.content || ""),
    langs,
  }
}
export function Projects() {
  const { arg } = useApp()
  return arg === "ideas" ? <Ideas /> : <Library />
}
function Library() {
  const {
    s,
    t,
    go,
    update,
    store: { ro, demo },
    arg,
  } = useApp()
  const { link } = useConnection()
  const [input, edit] = useState(handle(s.profile.github)),
    [username, choose] = useState(handle(s.profile.github)),
    [list, set] = useState<Repository[]>([]),
    [busy, wait] = useState(false),
    [err, error] = useState(""),
    [page, more] = useState(1),
    [has, hasNext] = useState(false),
    [term, search] = useState(""),
    [mode, filter] = useState(0),
    [revision, reload] = useState(0),
    [picked, open] = useState<Repository>()
  const account = link?.login || username
  const connected = !!link?.login
  useEffect(() => {
    if (!link || !account) return
    if (!loginName(account)) {
      error(t("Check your GitHub username.", "Verifică numele de utilizator GitHub."))
      return
    }
    let alive = true
    error("")
    wait(true)
    if (page === 1) set([])
    async function refresh() {
      try {
        const data = connected
          ? await callGit("repos", { login: account, page })
          : {
              items: await request(
                "users/" + account + "/repos?type=owner&sort=pushed&per_page=100&page=" + page,
              ),
            }
        if (!alive) return
        const repos: Repository[] = data.items.filter((r: Repository) => repoName(r.name))
        set((prev) =>
          page === 1 ? repos : [...prev, ...repos.filter((x) => !prev.some((y) => y.name === x.name))],
        )
        hasNext(data.more ?? repos.length === 100)
        if (arg && page === 1) {
          const target = repos.find((x) => arg === account + "/" + x.name || arg === x.name)
          if (target) {
            filter(target.fork ? 1 : 0)
            open(target)
          }
        }
      } catch (e) {
        if (alive) error(feedback(t, (e as Error).message))
      } finally {
        if (alive) wait(false)
      }
    }
    void refresh()
    return () => {
      alive = false
    }
  }, [link, account, page, revision])
  const visible = list.filter(
    (r) =>
      (mode === 1 ? r.fork : mode === 2 ? r.private : !r.fork) &&
      [r.name, r.description, r.language, ...(r.topics || [])]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase().trim()),
  )
  const publish = (
    <button className="primary" onClick={() => go("github")}>
      <Git />
      {t("Publish a project", "Publică un proiect")}
    </button>
  )
  return (
    <Page
      title={t("My projects", "Proiectele mele")}
      desc={t(
        "Your GitHub repositories with explanations based on documentation and source structure.",
        "Lucrările tale de pe GitHub, explicate pe baza documentației și structurii fișierelor.",
      )}
      action={publish}
    >
      <div className="pills sections">
        <button className="chosen">GitHub</button>
        <button onClick={() => go("projects", "ideas")}>{t("Project ideas", "Idei de proiecte")}</button>
      </div>
      <div className="stack">
        <div className="card pad stack">
          {connected ? (
            <div className="row wrap">
              <div className="flex">
                <span className="tile inkTile">
                  <Git />
                </span>
                <div>
                  <h2>@{account}</h2>
                  <small>
                    {t(
                      "Public projects and authorized private repositories",
                      "Proiecte publice și depozite private autorizate",
                    )}
                  </small>
                </div>
              </div>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => {
                  more(1)
                  reload((n) => n + 1)
                }}
              >
                <RefreshCw />
                {t("Sync", "Sincronizează")}
              </button>
            </div>
          ) : (
            <>
              <form
                className="ghform"
                onSubmit={(e) => {
                  e.preventDefault()
                  const user = handle(input)
                  if (!loginName(user)) {
                    error(t("Invalid username", "Utilizator invalid"))
                    return
                  }
                  choose(user)
                  more(1)
                  search("")
                  filter(0)
                  reload((n) => n + 1)
                  update({ profile: { ...s.profile, github: user } })
                }}
              >
                <label>
                  {t("Public GitHub profile", "Profilul public GitHub")}
                  <input
                    value={input}
                    placeholder={t("Username or github.com/username", "Utilizator sau github.com/utilizator")}
                    onChange={(e) => edit(e.target.value)}
                    maxLength={150}
                    required
                  />
                </label>
                <button className="secondary" disabled={!input.trim() || busy}>
                  <RefreshCw />
                  {t("Load projects", "Încarcă proiecte")}
                </button>
              </form>
              <small>
                {t(
                  "Public preview works without connecting. For private projects, ",
                  "Poți vedea proiectele publice fără conectare. Pentru cele private, ",
                )}
                <button className="link" onClick={() => go("github", "connect")}>
                  {t("connect your account", "conectează contul")}
                </button>
                {demo && t(" · Demo profile", " · Profil demonstrativ")}
              </small>
            </>
          )}
          {err && <p className="error">{err}</p>}
          {list.length > 0 && (
            <div className="row wrap">
              <div className="pills">
                {[t("Originals", "Proprii"), "Forks", t("Private", "Private")]
                  .slice(0, connected ? 3 : 2)
                  .map((label, i) => (
                    <button key={i} className={i === mode ? "chosen" : ""} onClick={() => filter(i)}>
                      {label} ·{" "}
                      {list.filter((x) => (i === 0 ? !x.fork : i === 1 ? x.fork : x.private)).length}
                    </button>
                  ))}
              </div>
              <label className="ghfind">
                <Search size={16} />
                <input
                  placeholder={t("Project or language", "Proiect sau limbaj")}
                  value={term}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            </div>
          )}
        </div>
        {busy && <progress />}
        {!visible.length && !busy && !err && (
          <div className="card pad emptygh">
            <FolderGit2 size={37} color="var(--teal)" />
            <h2>
              {account
                ? t("No projects in this selection", "Niciun proiect în această selecție")
                : t("Your portfolio starts here", "Aici începe portofoliul tău")}
            </h2>
            <p>
              {account
                ? t(
                    "Check the username, search filters or access permissions.",
                    "Verifică numele de utilizator, filtrele sau permisiunile de acces.",
                  )
                : t(
                    "Enter your GitHub username to see each project's purpose, technologies and file structure.",
                    "Scrie numele tău de utilizator GitHub ca să vezi ce face fiecare proiect, tehnologiile și structura fișierelor.",
                  )}
            </p>
          </div>
        )}
        <div className="ghcards">
          {visible.map((r) => (
            <article className="card pad stack" key={r.name}>
              <div className="row">
                <span className="tile green">
                  <FolderGit2 size={21} />
                </span>
                <div className="buttons">
                  {r.fork && <GitFork size={16} />}
                  {r.private && <LockKeyhole size={15} />}
                  <span className="flex">
                    <Star size={15} />
                    {r.stargazers_count}
                  </span>
                </div>
              </div>
              <div>
                <h2>{r.name}</h2>
                <small>
                  {account} · {new Date(r.pushed_at).toLocaleDateString(ro ? "ro-RO" : "en-GB")}
                  {r.archived ? " · " + t("Archived", "Arhivat") : ""}
                </small>
              </div>
              <p>
                {r.description ||
                  (r.language
                    ? t("Project in ", "Proiect în ") +
                      r.language +
                      (r.topics?.length ? " · " + r.topics.slice(0, 3).join(", ") : "") +
                      "."
                    : t(
                        "Open the project for details about its files.",
                        "Deschide proiectul pentru detalii despre fișiere.",
                      ))}
              </p>
              <Tags
                items={Array.from(
                  new Set([r.language, ...(r.topics || []).slice(0, 4)].filter((x): x is string => !!x)),
                )}
              />
              <div className="row wrap cardfoot">
                <button className="secondary" onClick={() => open(r)}>
                  <BookOpen />
                  {t("Explain project", "Explică proiectul")}
                </button>
                <a
                  href={"https://github.com/" + account + "/" + r.name}
                  target="_blank"
                  rel="noreferrer"
                  className="link"
                >
                  GitHub <ExternalLink size={15} />
                </a>
              </div>
            </article>
          ))}
        </div>
        {has && !!account && !busy && !err && (
          <button className="secondary" onClick={() => more(page + 1)}>
            {t("Load more", "Încarcă mai multe")}
          </button>
        )}
        {s.repos.length > 0 && !demo && (
          <details className="card pad">
            <summary>
              {t("Saved technical reports", "Rapoarte tehnice salvate")} · {s.repos.length}
            </summary>
            {s.repos.map((r) => (
              <button
                key={r.source || r.name}
                className="lesson"
                onClick={() => go("projects", r.source || r.name)}
              >
                <CodeXml />
                <b className="grow">{r.name}</b>
                {r.lines} {t("lines", "linii")} · {t("View project", "Vezi proiectul")}
              </button>
            ))}
          </details>
        )}
      </div>
      {picked && (
        <DetailsView item={picked} login={account} connected={connected} close={() => open(undefined)} />
      )}
    </Page>
  )
}
function DetailsView({
  item: r,
  login,
  connected,
  close,
}: {
  item: Repository
  login: string
  connected: boolean
  close: () => void
}) {
  const {
    t,
    store: { ro },
    go,
  } = useApp()
  const [data, set] = useState<Details>(),
    [err, error] = useState("")
  useEffect(() => {
    let on = true
    getDetails(login, r.name, connected)
      .then((d) => {
        if (on) set(d)
      })
      .catch((e) => {
        if (on) error(feedback(t, e.message))
      })
    return () => {
      on = false
    }
  }, [r.name, login, connected])
  const url = "https://github.com/" + login + "/" + r.name
  const info = explain(r.name, data?.files || [], data?.examples || [], ro, r.description || "", data?.readme)
  const desc = summary(data?.readme || "", r.name)
  const values = Object.entries(data?.langs || {}),
    total = values.reduce((n, [, v]) => n + v, 0)
  const blurb = [r.name, info.about, info.stack.slice(0, 5).join(", "), r.private ? "" : url]
    .filter(Boolean)
    .join(" · ")
  return (
    <Dialog wide close={close} title={r.name}>
      <div className="stack ghdetail">
        <div className="row wrap">
          <a className="link" href={url} target="_blank" rel="noreferrer">
            {login}/{r.name} <ExternalLink size={15} />
          </a>
          <span className="tag">{r.private ? t("Private", "Privat") : "Public"}</span>
        </div>
        {err && <p className="error">{err}</p>}
        {!data && !err && <progress />}
        <div className="note">
          <h3>{t("What it does", "Ce face proiectul")}</h3>
          <p>
            {r.description ||
              desc ||
              (data && info.codeCount
                ? info.about
                : t("No written overview available.", "Proiectul nu are încă o descriere."))}
          </p>
          {desc && r.description && desc !== r.description && <p>{desc}</p>}
          {info.detail && info.detail !== desc && <p>{info.detail}</p>}
        </div>
        {!!info.features.length && (
          <ul>
            {info.features.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        )}
        {!!data && (
          <>
            {!!info.functions.length && (
              <div>
                <h3>{t("Functions and classes", "Funcții și clase")}</h3>
                <p>{data.examples?.[0]?.path}</p>
                <Tags items={info.functions} />
              </div>
            )}
            <h3>{t("Technologies", "Tehnologii")}</h3>
            <Tags
              items={Array.from(
                new Set([
                  ...values.map(([k, v]) => k + " · " + Math.round((v * 100) / (total || 1)) + "%"),
                  ...info.stack.filter((s) => !(s in data.langs)),
                  ...(r.topics || []),
                ]),
              ).slice(0, 18)}
            />
            <div>
              <h3>{t("How the project is organized", "Cum este organizat proiectul")}</h3>
              <small>
                {data.files.length}
                {data.truncated ? "+" : ""} {t("files", "fișiere")} · {info.codeCount}{" "}
                {t("recognized source files", "fișiere sursă identificate")}
              </small>
            </div>
            {info.groups.map((g) => (
              <div key={g.name} className="ghgroup">
                <b>{g.name}</b>
                <span>
                  {g.paths.slice(0, 4).join(" · ")}
                  {g.paths.length > 4 ? " +" + (g.paths.length - 4) : ""}
                </span>
              </div>
            ))}
            {!!data.readme && (
              <details>
                <summary>README</summary>
                <pre className="reading">{data.readme.slice(0, 26000)}</pre>
              </details>
            )}
            <div className="cvline">
              <h3>{t("Draft for your CV", "Formulare pentru CV")}</h3>
              <p>{blurb}</p>
              <small>
                {t(
                  "Include your exact contribution and any measured result.",
                  "Completează cu partea realizată de tine și un rezultat măsurabil.",
                )}
              </small>
            </div>
            <div className="buttons">
              <button className="primary" onClick={() => go("cv", "entry:" + blurb)}>
                <FileText />
                {t("Add to CV draft", "Adaugă în ciorna CV-ului")}
              </button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  )
}
export function Ideas() {
  const { s, t, go, update, arg } = useApp(),
    plans = recommend(s, t),
    [id, set] = useState(arg || Object.keys(s.projects).at(-1) || plans[0].title)
  const p = plans.find((a) => a.title === id) || plans[0],
    items = s.projects[p.title] || [],
    complete = items.length === p.steps.length
  return (
    <Page
      title={t("Project ideas", "Idei de proiecte")}
      action={
        <button className="secondary" onClick={() => go("projects")}>
          {t("My projects", "Proiectele mele")}
        </button>
      }
      desc={t(
        "Build evidence for the skills your target roles require.",
        "Demonstrează competențele cerute de joburile vizate.",
      )}
    >
      <div className="dashgrid profile">
        <section className="card pad stack">
          <div className="row">
            <h2>{p.title}</h2>
            <span className="tag green">{p.level}</span>
          </div>
          <p>
            {Math.ceil((p.hours * 7) / s.profile.hours)} {t("days at", "zile la")} {s.profile.hours}{" "}
            {t("hours per week", "ore pe săptămână")}
          </p>
          <Tags items={p.skills} good={verified(s)} />
          <div className="row">
            <h3>{t("Milestones", "Etape")}</h3>
            <b>
              {items.length}/{p.steps.length}
            </b>
          </div>
          <Bar val={(items.length / p.steps.length) * 100} />
          <div>
            {p.steps.map((x, i) => (
              <label className="step" key={i}>
                <input
                  type="checkbox"
                  checked={items.includes(i)}
                  onChange={() => {
                    const done = items.includes(i)
                    update({
                      projects: {
                        ...s.projects,
                        [p.title]: done ? items.filter((a) => a !== i) : [...items, i],
                      },
                    })
                  }}
                />
                {x}
              </label>
            ))}
          </div>
          {complete && (
            <p>
              {t(
                "All milestones complete. Publish your project, then add the project to your CV.",
                "Ai finalizat etapele. Publică proiectul, apoi adaugă proiectul în CV.",
              )}
            </p>
          )}
          <button className="primary" onClick={() => go("github")}>
            {t("Publish on GitHub", "Publică pe GitHub")}
          </button>
        </section>
        <div className="card pad">
          <h2>{t("Project recommendations", "Proiecte recomandate")}</h2>
          {plans.map((a, i) => (
            <Item
              key={a.title}
              icon={<FolderKanban />}
              title={a.title}
              color={a.title === p.title ? "green" : "gray"}
              sub={
                (i === 0 ? t("Top pick · ", "Recomandat · ") : "") +
                a.hours +
                " h · " +
                (s.projects[a.title]?.length || 0) +
                "/6"
              }
              click={() => set(a.title)}
            />
          ))}
        </div>
      </div>
    </Page>
  )
}
