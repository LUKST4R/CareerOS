import { useEffect, useRef, useState, useMemo } from "react"
import {
  FolderOpen,
  UploadCloud,
  FileText,
  LockKeyhole,
  Globe,
  Download,
  CheckCircle2,
  FileArchive,
  RefreshCw,
  Files,
  ExternalLink,
} from "lucide-react"
import { useApp, Page, Tags, Bar, Git } from "./context"
import { ConnectionPanel, useConnection, feedback, tokenSettings } from "./gitaccount"
import { type Bundle, type Stage, pack, mdPart, publish, zipFiles } from "./bundle"
import { repoName, secretLike, maxBytes } from "./gitpolicy"
import { generateReadme, explain } from "./explain"
import { gitZip } from "./gitarchive"
import { jsonHeaders } from "./session"
import { analyze } from "./analysis"
export { Projects } from "./projects"

const format = (size: number) =>
  size > 1048576
    ? (size / 1048576).toFixed(1) + " MB"
    : size > 1024
      ? Math.ceil(size / 1024) + " KB"
      : size + " B"
export function GitHub() {
  const {
    s,
    t,
    store: { ro, demo },
    isAdmin,
    arg,
    login,
    update,
    go,
    cloud,
  } = useApp()
  const connection = useConnection(),
    account = connection.link?.login
  const [original, set] = useState<Bundle>(),
    [omitted, omit] = useState<Set<string>>(new Set()),
    [name, rename] = useState(""),
    [desc, describe] = useState(""),
    [priv, protect] = useState(true),
    [lang, language] = useState(ro),
    [custom, edit] = useState<string>(),
    [err, error] = useState(""),
    [busy, wait] = useState(false),
    [step, progress] = useState(0),
    [result, done] = useState(""),
    [drag, hover] = useState(false)
  const [show, toggleConnect] = useState(false)
  const [existing, setExisting] = useState(false)
  const [problem, setProblem] = useState("")
  const [zipping, zipWait] = useState(false)
  const stage = useRef<Stage>({ hashes: new Map() })
  const folder = useRef<HTMLInputElement>(null),
    file = useRef<HTMLInputElement>(null)
  const locked = busy || zipping || !!stage.current.id
  const bundle = useMemo(
    () =>
      original && {
        ...original,
        parts: original.parts.filter((p) => !omitted.has(p.path)),
        old: omitted.has(original.old) ? "" : original.old,
      },
    [original, omitted],
  )
  function toggle(path: string) {
    if (locked) return
    if (
      custom !== undefined &&
      !confirm(
        t(
          "Rebuild README from the new list? This replaces your edits.",
          "Regenerezi README-ul din noua listă? Se vor înlocui modificările tale.",
        ),
      )
    )
      return
    const next = new Set(omitted)
    if (next.has(path)) next.delete(path)
    else next.add(path)
    omit(next)
    edit(undefined)
  }
  const paths = useMemo(() => bundle?.parts.map((p) => p.path) || [], [bundle])
  const sources = useMemo(
    () =>
      bundle?.parts
        .filter((p) => p.content && !/\.(lock|map)$/.test(p.path) && p.bytes.length < 250000)
        .map((p) => ({ path: p.path === bundle.old ? "README.md" : p.path, body: p.content! })) || [],
    [bundle],
  )
  const generated = useMemo(
    () => generateReadme(name, paths, sources, lang, desc),
    [name, paths, sources, lang, desc],
  )
  const readme = custom ?? generated
  const parts = bundle ? [...bundle.parts, mdPart(readme)] : []
  const total = parts.reduce((n, f) => n + f.bytes.length, 0)
  const issue = !paths.length
    ? "empty"
    : !repoName(name)
      ? "name"
      : total > maxBytes
        ? "size"
        : !readme.trim() || secretLike(readme) || secretLike(desc)
          ? "invalid"
          : ""
  const blocked = !!issue || !bundle || busy || zipping
  const needsAccess = ["createDenied", "contentsDenied", "accountDenied", "wrongTarget", "noAccess"].includes(
    problem,
  )
  const canSwitch = !locked && !existing && ["createDenied", "name"].includes(problem)
  function chooseDestination(value: boolean) {
    if (locked) return
    setExisting(value)
    setProblem("")
    error("")
    progress(0)
  }
  useEffect(() => {
    if (isAdmin && arg === "careeros" && cloud === "online") void fromSource()
  }, [isAdmin, arg])
  async function fromSource() {
    if (!isAdmin || locked) return
    error("")
    wait(true)
    try {
      const response = await fetch("/api/source", {
        method: "POST",
        headers: jsonHeaders(),
        body: "{}",
        redirect: "error",
        cache: "no-store",
      })
      if (!response.ok) throw Error()
      const archive = new File([await response.blob()], "CareerOS.zip")
      await load([archive], true)
    } catch {
      error(feedback(t, "source"))
    } finally {
      wait(false)
    }
  }
  async function load(list: File[], own = false) {
    if (!list.length || locked) return
    wait(true)
    error("")
    setProblem("")
    done("")
    set(undefined)
    try {
      const b = await pack(list)
      const included = b.parts.find((p) => p.path === b.old)
      if (own && (b.skipped.length || !included?.content)) throw Error("archive")
      const originalSource =
        !!included?.content &&
        (own ||
          (b.name === "CareerOS" &&
            included.content.startsWith("# CareerOS") &&
            b.parts.some((x) => x.path === "src/portfolio.tsx")))
      // Re-opening a previous source ZIP should preserve its generated README.
      const restored =
        !!included?.content &&
        included.content.startsWith("# " + b.name + "\n") &&
        /^## (Project structure|Structura proiectului|Files|Fișiere)\s*$/m.test(included.content)
      if (originalSource || restored) {
        b.parts = b.parts.filter((p) => p !== included)
        b.old = ""
      }
      omit(new Set())
      set(b)
      rename(b.name)
      edit(originalSource || restored ? included?.content : undefined)
      describe(
        originalSource
          ? "Student workspace for technical practice, CVs, GitHub portfolios and internships."
          : "",
      )
      progress(0)
    } catch (e) {
      const key = (e as Error).message
      error(feedback(t, ["path", "duplicate", "size", "empty"].includes(key) ? key : "archive"))
    } finally {
      wait(false)
    }
  }
  function reset() {
    stage.current = { hashes: new Map() }
    setExisting(false)
    setProblem("")
    progress(0)
    set(undefined)
    done("")
    error("")
    protect(true)
  }
  async function download(git = false) {
    if (zipping || busy || issue) return
    zipWait(true)
    try {
      const buffer = git ? await gitZip(name, parts) : zipFiles(parts)
      const a = document.createElement("a")
      a.href = URL.createObjectURL(new Blob([new Uint8Array(buffer)], { type: "application/zip" }))
      a.download = name + (git ? "-git.zip" : ".zip")
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    } catch {
      error(feedback(t, "archive"))
    } finally {
      zipWait(false)
    }
  }
  async function push() {
    if (blocked) return
    if (!account) {
      toggleConnect(true)
      return
    }
    wait(true)
    error("")
    setProblem("")
    try {
      const res = await publish(
        parts,
        { login: account, repo: name, desc: desc.replace(/\s+/g, " ").trim(), private: priv, existing },
        stage.current,
        progress,
      )
      const source = account + "/" + res.repo
      done(source)
      if (demo || cloud !== "online") return
      try {
        const report = await analyze(
          name,
          [
            ...sources.filter((x) => x.path !== "README.md").slice(0, 30),
            { path: "README.md", body: readme },
          ],
          source,
        )
        update({
          profile: { ...s.profile, github: account },
          repos: [report, ...s.repos.filter((x) => x.source !== source)].slice(0, 20),
        })
      } catch {
        update({ profile: { ...s.profile, github: account } })
      }
    } catch (e) {
      const code = (e as Error).message
      setProblem(code)
      error(feedback(t, code))
    } finally {
      wait(false)
    }
  }
  const choose = (
    <>
      <input
        hidden
        ref={folder}
        type="file"
        multiple
        {...{ webkitdirectory: "" }}
        onChange={(e) => {
          load(Array.from(e.target.files || []))
          e.target.value = ""
        }}
      />
      <input
        hidden
        type="file"
        ref={file}
        multiple
        onChange={(e) => {
          load(Array.from(e.target.files || []))
          e.target.value = ""
        }}
      />
    </>
  )
  return (
    <Page
      title={t("New GitHub repository", "Repo nou pe GitHub")}
      desc={t(
        "Choose your files, review the README and publish a new repository.",
        "Alege fișierele, verifică README-ul și publică un repo nou.",
      )}
      action={
        <button className="secondary" onClick={() => go("projects")} disabled={busy}>
          <FolderOpen />
          {t("My projects", "Proiectele mele")}
        </button>
      }
    >
      <div className="stack">
        {result ? (
          <section className="card pad stack">
            <CheckCircle2 color="var(--teal)" size={36} />
            <h2>
              {t("Published", "Publicat")} · {result}
            </h2>
            <p>
              {parts.length} {t("files including README", "fișiere cu README inclus")} ·{" "}
              {priv ? t("Private", "Privat") : t("Public", "Public")}
            </p>
            <div className="buttons">
              <a href={"https://github.com/" + result} target="_blank" rel="noreferrer" className="primary">
                <ExternalLink />
                {t("Open on GitHub", "Vezi pe GitHub")}
              </a>
              <button className="secondary" onClick={() => go("projects", result)}>
                {t("Project details", "Explicația proiectului")}
              </button>
              <button className="link" disabled={busy || zipping} onClick={reset}>
                {t("New project", "Alt proiect")}
              </button>
            </div>
          </section>
        ) : (
          <>
            {(bundle || account || arg === "connect") && (
              <ConnectionPanel
                {...connection}
                disabled={busy || zipping}
                show={show}
                toggle={toggleConnect}
                scoped={existing || !!stage.current.id}
                repo={name}
              />
            )}
            {!bundle && (isAdmin || arg === "careeros") && (
              <section className="card ghsource">
                <span className="tile inkTile">
                  <Git size={22} />
                </span>
                <div className="grow">
                  <h3>CareerOS</h3>
                  <small>
                    {t(
                      "The site source, documentation and tests. No user profiles or keys.",
                      "Codul site-ului, documentația și testele. Fără profiluri de utilizator sau chei.",
                    )}
                  </small>
                </div>
                {isAdmin ? (
                  <button className="secondary" disabled={busy} onClick={fromSource}>
                    {t("Load CareerOS", "Încarcă sursele CareerOS")}
                  </button>
                ) : cloud === "guest" ? (
                  <a className="primary" target="_top" href={login}>
                    {t("Sign in as owner", "Intră în contul proprietarului")}
                  </a>
                ) : (
                  <small>{feedback(t, "source")}</small>
                )}
              </section>
            )}
            {choose}
            {!bundle ? (
              <div className="split gh-layout">
                <section
                  className={"card uploadzone " + (drag ? "over" : "")}
                  onDragOver={(e) => {
                    e.preventDefault()
                    hover(true)
                  }}
                  onDragLeave={() => hover(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    hover(false)
                    if (Array.from(e.dataTransfer.items).some((x) => x.webkitGetAsEntry?.()?.isDirectory))
                      error(
                        t("Use Choose folder for directories.", "Folosește Alege folder pentru directoare."),
                      )
                    else load(Array.from(e.dataTransfer.files))
                  }}
                >
                  <span className="dropicon">
                    <UploadCloud size={34} />
                  </span>
                  <h2>{t("Add your project", "Adaugă proiectul")}</h2>
                  <p>
                    {t(
                      "Drop a ZIP or files here, or choose a project folder.",
                      "Trage aici un ZIP sau fișiere individuale ori selectează folderul proiectului.",
                    )}
                  </p>
                  <div className="buttons">
                    <button className="primary" disabled={busy} onClick={() => folder.current?.click()}>
                      <FolderOpen />
                      {t("Choose folder", "Alege folder")}
                    </button>
                    <button className="secondary" disabled={busy} onClick={() => file.current?.click()}>
                      <FileArchive />
                      {t("ZIP or files", "ZIP sau fișiere")}
                    </button>
                  </div>
                  <small>
                    {t(
                      "Up to 499 files · 8 MB each · 20 MB total",
                      "Maximum 499 de fișiere · 8 MB fiecare · 20 MB total",
                    )}
                  </small>
                  {busy && <progress />}
                  {err && <p className="error">{err}</p>}
                </section>
                <section className="card pad stack">
                  <h2>{t("Before publishing", "Înainte de publicare")}</h2>
                  {[
                    [
                      <Files />,
                      t("File review", "Verifici fișierele"),
                      t(
                        "Folder names are kept. See exactly what will be sent.",
                        "Păstrăm subfolderele. Vezi exact ce vei trimite.",
                      ),
                    ],
                    [
                      <FileText />,
                      t("Editable README", "Editezi README-ul"),
                      t(
                        "Generated locally from your source, structure and project settings.",
                        "Se generează local din cod, structura proiectului și configurări.",
                      ),
                    ],
                    [
                      <LockKeyhole />,
                      t("Private by default", "Alegi vizibilitatea"),
                      t(
                        "A new private repository is the default. You can make it public.",
                        "Proiectul este privat implicit. Îl poți face public.",
                      ),
                    ],
                  ].map(([icon, title, sub], i) => (
                    <div className="flex ghguide" key={i}>
                      <span className="tile green">{icon}</span>
                      <div>
                        <b>{title}</b>
                        <p>{sub}</p>
                      </div>
                    </div>
                  ))}
                </section>
              </div>
            ) : (
              <div className="split gh-prepare">
                <section className="card pad stack">
                  <div className="row wrap">
                    <h2>{t("Destination", "Destinație")}</h2>
                    <button className="link" disabled={busy || zipping} onClick={reset}>
                      {t("Start over", "Reia de la început")}
                    </button>
                  </div>
                  <div className="pills gh-mode" role="group" aria-label={t("Destination", "Destinație")}>
                    <button
                      className={!existing ? "chosen" : ""}
                      aria-pressed={!existing}
                      disabled={locked}
                      onClick={() => chooseDestination(false)}
                    >
                      {t("New repository", "Repo nou")}
                    </button>
                    <button
                      className={existing ? "chosen" : ""}
                      aria-pressed={existing}
                      disabled={locked}
                      onClick={() => chooseDestination(true)}
                    >
                      {t("Empty repository", "Repo gol")}
                    </button>
                  </div>
                  {existing && !stage.current.id && (
                    <div className="gh-help">
                      <strong>{t("Only this repository needs access", "Acces doar la acest repo")}</strong>
                      <p>
                        {t(
                          "Create an empty repository on your own account. Leave README, .gitignore and license off. Match its exact name and visibility below.",
                          "Creează un repo gol în contul tău. Lasă dezactivate README, .gitignore și licența. Alege mai jos același nume și aceeași vizibilitate.",
                        )}
                      </p>
                      <a className="link" href="https://github.com/new" target="_blank" rel="noreferrer">
                        {t("Open GitHub", "Deschide GitHub")} <ExternalLink size={15} />
                      </a>
                      <p>
                        {t(
                          "Select only this repo on your token and allow Contents to Read and write. The README is uploaded first.",
                          "În setările tokenului selectează doar acest repo și acordă Read and write pentru Contents. README-ul se încarcă primul.",
                        )}
                      </p>
                      {account && (
                        <button className="link" disabled={blocked} onClick={() => toggleConnect(true)}>
                          {t("Change token", "Schimbă tokenul")}
                        </button>
                      )}
                    </div>
                  )}
                  <label>
                    {t("Repository name", "Numele proiectului")}
                    <input
                      value={name}
                      disabled={locked}
                      onChange={(e) => {
                        rename(e.target.value)
                        setProblem("")
                        error("")
                      }}
                      maxLength={100}
                    />
                  </label>
                  <label>
                    {t("What does your project do? (optional)", "Ce face proiectul tău? (opțional)")}
                    <textarea
                      disabled={locked}
                      value={desc}
                      maxLength={260}
                      rows={2}
                      placeholder={t(
                        "Example: A C tool that manages student grades.",
                        "Ex. Program în C pentru gestionarea notelor studenților.",
                      )}
                      onChange={(e) => describe(e.target.value)}
                    />
                  </label>
                  <div className="pills">
                    <button className={priv ? "chosen" : ""} disabled={locked} onClick={() => protect(true)}>
                      <LockKeyhole />
                      {t("Private", "Privat")}
                    </button>
                    <button
                      disabled={locked}
                      className={!priv ? "chosen" : ""}
                      onClick={() => protect(false)}
                    >
                      <Globe />
                      Public
                    </button>
                  </div>
                  {!priv && (
                    <p className="error">
                      {t(
                        "Anyone will be able to read and copy these files.",
                        "Oricine va putea vedea și copia fișierele publicate.",
                      )}
                    </p>
                  )}
                  <Tags items={explain(name, paths, [], ro).stack.slice(0, 10)} />
                  <details open>
                    <summary>
                      {parts.length}{" "}
                      {parts.length === 1
                        ? t("included file", "fișier inclus")
                        : t("included files", "fișiere incluse")}{" "}
                      · {format(total)}
                    </summary>
                    <div className="filelist">
                      {[...original!.parts, mdPart(readme)].map((p) => (
                        <div className="row" key={p.path}>
                          <label className="file-choice">
                            <input
                              type="checkbox"
                              checked={!omitted.has(p.path)}
                              disabled={locked || p.path === "README.md"}
                              onChange={() => toggle(p.path)}
                            />
                            <span>{p.path}</span>
                          </label>
                          <small>{format(p.bytes.length)}</small>
                        </div>
                      ))}
                    </div>
                  </details>
                  {bundle.old && (
                    <small>
                      {t("Original README saved as ", "README-ul inițial se păstrează în ")}
                      {bundle.old}
                    </small>
                  )}
                  {!!bundle.skipped.length && (
                    <details className="skips" open>
                      <summary>
                        {bundle.skipped.length}{" "}
                        {bundle.skipped.length === 1
                          ? t("excluded file", "fișier exclus")
                          : t("excluded files", "fișiere excluse")}
                      </summary>
                      <div className="filelist">
                        {bundle.skipped.map((p, i) => (
                          <div key={i} className="row">
                            <span>{p.path}</span>
                            <small>
                              {p.reason === "ignored"
                                ? ".gitignore"
                                : p.reason === "private"
                                  ? t("sensitive", "sensibil")
                                  : p.reason === "workflow"
                                    ? "GitHub Actions"
                                    : t("local", "local")}
                            </small>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                  <small>
                    {t(
                      "Uncheck files to omit them. Review for secrets. We respect .gitignore and skip Git history, node_modules and GitHub Actions workflows.",
                      "Debifează ce vrei să păstrezi local. Verifică dacă au rămas date sensibile. Respectăm .gitignore și excludem istoricul Git, node_modules și fluxurile GitHub Actions.",
                    )}
                  </small>
                </section>
                <section className="card pad stack">
                  <div className="row wrap">
                    <h2>README.md</h2>
                    <div className="buttons">
                      <select
                        aria-label="README language"
                        className="snug"
                        disabled={locked}
                        value={lang ? "ro" : "en"}
                        onChange={(e) => {
                          if (
                            custom !== undefined &&
                            !confirm(t("Replace your edits?", "Înlocuiești modificările?"))
                          )
                            return
                          language(e.target.value === "ro")
                          edit(undefined)
                        }}
                      >
                        <option value="ro">Română</option>
                        <option value="en">English</option>
                      </select>
                      <button
                        disabled={locked}
                        className="icon"
                        title={t("Regenerate", "Regenerează")}
                        onClick={() => {
                          if (
                            custom === undefined ||
                            confirm(t("Replace your edits?", "Înlocuiești modificările?"))
                          )
                            edit(undefined)
                        }}
                      >
                        <RefreshCw size={17} />
                      </button>
                    </div>
                  </div>
                  <textarea
                    disabled={locked}
                    className="mdeditor"
                    aria-label="README.md"
                    spellCheck={false}
                    rows={16}
                    maxLength={100000}
                    value={readme}
                    onChange={(e) => edit(e.target.value)}
                  />
                  <small>
                    {t(
                      "Review the draft and verify suggested commands. CareerOS never executes your project.",
                      "Verifică descrierea și comenzile sugerate. CareerOS nu rulează proiectul încărcat.",
                    )}
                  </small>
                  {account && (
                    <b className="ghdest">
                      {account}/{name} · {priv ? t("Private", "Privat") : "Public"}
                    </b>
                  )}
                  {issue && <p className="error">{feedback(t, issue)}</p>}
                  {busy && <Bar val={step} />}
                  {err && (
                    <div className="gh-help gh-failure" role="alert">
                      <p className="error">{err}</p>
                      {needsAccess && (
                        <div className="buttons">
                          <a className="link" href={tokenSettings} target="_blank" rel="noreferrer">
                            {t("Check token permissions", "Verifică permisiunile tokenului")}{" "}
                            <ExternalLink size={15} />
                          </a>
                          <button
                            className="link"
                            disabled={busy || zipping}
                            onClick={() => toggleConnect(true)}
                          >
                            {t("Change token", "Schimbă tokenul")}
                          </button>
                        </div>
                      )}
                      {canSwitch && (
                        <button
                          className="secondary"
                          disabled={busy || zipping}
                          onClick={() => chooseDestination(true)}
                        >
                          {t("Use an empty repository", "Folosește un repo gol")}
                        </button>
                      )}
                    </div>
                  )}
                  {err && stage.current.id && (
                    <small>
                      {t(
                        "The repository exists. Retry to finish sending the files.",
                        "Repo-ul este creat. Reîncearcă pentru a termina încărcarea.",
                      )}
                    </small>
                  )}
                  <div className="buttons">
                    <button disabled={blocked} className="primary" onClick={push}>
                      <Git />
                      {busy
                        ? step + "%"
                        : !account
                          ? t("Connect to publish", "Conectează-te pentru publicare")
                          : stage.current.id
                            ? t("Retry upload", "Reîncearcă publicarea")
                            : existing
                              ? t("Upload to empty repository", "Încarcă în repo-ul gol")
                              : t("Create GitHub repository", "Creează repo pe GitHub")}
                    </button>
                    <button
                      className="secondary"
                      disabled={!!issue || busy || zipping}
                      onClick={() => download(true)}
                    >
                      <Download />{" "}
                      {zipping ? t("Preparing…", "Pregătesc…") : t("Download Git ZIP", "Descarcă ZIP Git")}
                    </button>
                  </div>
                  <details key={problem} className="repo-options gh-web" open={needsAccess}>
                    <summary>
                      {t("Publish in your browser without a token", "Publică din browser fără token")}
                    </summary>
                    <ol>
                      <li>
                        {t(
                          "Download and extract your source ZIP, including README.md.",
                          "Descarcă și extrage arhiva cu fișierele și README.md.",
                        )}
                      </li>
                      <li>
                        {stage.current.id || existing ? (
                          t("Open the repository on GitHub.", "Deschide repo-ul pe GitHub.")
                        ) : (
                          <>
                            <a
                              href="https://github.com/new"
                              className="link"
                              target="_blank"
                              rel="noreferrer"
                            >
                              {t("Create an empty repository on GitHub", "Creează un repo gol pe GitHub")}
                            </a>{" "}
                            {t(
                              "without README, license or .gitignore.",
                              "fără README, licență sau .gitignore.",
                            )}
                          </>
                        )}
                      </li>
                      <li>
                        {t(
                          "Choose “uploading an existing file” or Add file > Upload files. Drag in the extracted files and folders, review them and select Commit changes.",
                          "Alege „uploading an existing file” sau Add file > Upload files. Trage fișierele și folderele extrase, verifică-le și apasă Commit changes.",
                        )}
                      </li>
                    </ol>
                    {parts.length > 100 && (
                      <p>
                        {t(
                          "Upload up to 100 files at a time or use GitHub Desktop.",
                          "Încarcă cel mult 100 de fișiere odată sau folosește GitHub Desktop.",
                        )}
                      </p>
                    )}
                    <button className="secondary" disabled={blocked} onClick={() => download(false)}>
                      <Download size={16} /> {t("Source ZIP with README", "ZIP cu surse și README")}
                    </button>
                  </details>
                  <details className="repo-options">
                    <summary>{t("Publish with GitHub Desktop", "Publică prin GitHub Desktop")}</summary>
                    <p>
                      {t(
                        "Extract the Git ZIP. In GitHub Desktop, use File → Add local repository, choose the extracted project folder and select Publish repository. Set visibility in Desktop.",
                        "Extrage ZIP-ul Git. În GitHub Desktop alege File → Add local repository, selectează folderul proiectului extras și apasă Publish repository. Alege acolo vizibilitatea.",
                      )}
                    </p>
                  </details>
                  <button
                    className="link"
                    disabled={!!issue || busy || zipping}
                    onClick={() => download(false)}
                  >
                    {t("Download source only (.zip)", "Descarcă doar fișierele (.zip)")}
                  </button>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </Page>
  )
}
