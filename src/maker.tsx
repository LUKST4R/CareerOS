import { useState } from "react"
import { Download, Save, Plus } from "lucide-react"
import { useApp, Page } from "./context"
import { extract, verified, unique } from "./core"
import { readText } from "./analysis"
import { makePDF } from "./resume"
import { download } from "./profile"

export function Maker() {
  const { s, t, store, toast, update, arg } = useApp()
  const p = s.profile
  const [v, set] = useState<Record<string, string>>(() => {
    const draft = s.draft || {
      name: p.name,
      title: p.goal,
      city: p.location,
      email: s.cv.match(/[\w.+-]+@[\w.-]+\.[a-z]+/i)?.[0] || "",
      link: p.github ? (p.github.includes("/") ? p.github : "github.com/" + p.github) : "",
      skills: unique([...extract(s.cv), ...verified(s)]).join(", "),
      school: [p.school, p.major].filter(Boolean).join(" · "),
      projects: store.demo
        ? "Student Management System — " +
          t(
            "Built a student records manager in C with binary file storage.",
            "Am creat în C un program de gestiune a studenților cu stocare în fișiere binare.",
          )
        : "",
      lang: store.ro ? "ro" : "en",
      theme: "0",
      extra: !store.demo ? s.cv : "",
    }
    if (arg.startsWith("entry:")) {
      const line = arg.slice(6)
      return {
        ...draft,
        projects: draft.projects?.includes(line)
          ? draft.projects
          : [draft.projects, line].filter(Boolean).join("\n"),
      }
    }
    return draft
  })
  const [jobId, target] = useState(arg.startsWith("entry:") ? s.target : arg || s.target),
    [busy, wait] = useState(false),
    [err, error] = useState("")
  const job = s.jobs.find((j) => j.id === jobId)
  const field = (k: string, val: string) => set((a) => ({ ...a, [k]: val }))
  const eng = v.lang === "en"
  const labels: Record<string, string[]> = {
    summary: ["Profile", "Profil"],
    school: ["Education", "Educație"],
    skills: ["Skills", "Competențe"],
    projects: ["Projects", "Proiecte"],
    work: ["Experience", "Experiență"],
    languages: ["Languages", "Limbi străine"],
    extra: ["Additional information", "Alte informații"],
  }
  const center = v.theme === "1",
    color = ["#09644e", "#204773", "#292738"][+v.theme] || "#09644e"
  const sections = (
    v.theme === "2"
      ? ["summary", "work", "projects", "skills", "school", "languages", "extra"]
      : Object.keys(labels)
  )
    .filter((k) => v[k]?.trim())
    .map((k) => ({ name: labels[k][eng ? 0 : 1], text: v[k] }))
  const contact = [v.email, v.phone, v.city, v.link].filter(Boolean).join("  ·  ")
  const resume = { name: v.name, title: v.title, contact, sections, center, color }
  const body = [v.name, v.title, contact, ...sections.map((x) => x.name + "\n" + x.text)]
    .filter(Boolean)
    .join("\n\n")
  const filename = "CV_" + (v.name.trim() || "CareerOS").replace(/[^a-zA-Z0-9ăâîșțĂÂÎȘȚ-]+/g, "_")
  function save() {
    if (!v.name.trim()) {
      error(t("Add your name.", "Completează numele."))
      return false
    }
    error("")
    update({ draft: v, cv: body, cvName: filename + ".pdf" })
    return true
  }
  async function pdf() {
    if (!save()) return
    wait(true)
    try {
      ;(await makePDF(resume)).save(filename + ".pdf")
    } catch {
      error(
        t(
          "PDF export failed. Try again or save the text.",
          "Exportul PDF a eșuat. Reîncearcă sau salvează textul.",
        ),
      )
    } finally {
      wait(false)
    }
  }
  const actions = (
    <div className="buttons">
      <button
        className="secondary"
        onClick={() => {
          if (save()) toast(t("CV updated", "CV actualizat"))
        }}
      >
        <Save />
        {t("Save CV", "Salvează CV")}
      </button>
      <button className="primary" disabled={busy} onClick={pdf}>
        <Download />
        {busy ? "…" : "PDF"}
      </button>
      <button className="link" onClick={() => download(filename + ".txt", body)}>
        TXT
      </button>
    </div>
  )
  const placeholders: Record<string, string> = {
    summary: t("What do you work on and what role are you looking for?", "Ce construiești și ce rol cauți?"),
    work: t("Employer · role · dates · results", "Angajator · rol · perioadă · rezultate"),
    projects: t(
      "Project name · technology · your contribution · link",
      "Nume proiect · tehnologii · contribuția ta · link",
    ),
    languages: "Română · nativ, English · B2",
    school: t("Faculty · degree · graduation year", "Facultate · specializare · an absolvire"),
  }
  return (
    <Page
      title="CV Maker"
      desc={t(
        "Edit your CV and save it to update job matching.",
        "Editează CV-ul și salvează-l pentru a actualiza potrivirea cu joburile.",
      )}
      action={actions}
    >
      {err && <p className="error">{err}</p>}
      <div className="split builder">
        <section className="card pad stack">
          <div className="formgrid">
            <label>
              {t("Template", "Șablon")}
              <select value={v.theme} onChange={(e) => field("theme", e.target.value)}>
                <option value="0">Campus</option>
                <option value="1">Studio</option>
                <option value="2">Classic</option>
              </select>
            </label>
            <label>
              {t("Section headings", "Titlurile secțiunilor")}
              <select value={v.lang} onChange={(e) => field("lang", e.target.value)}>
                <option value="ro">Română</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
          {!!s.jobs.length && (
            <details open={!!arg}>
              <summary>{t("Tailor to a job", "Adaptează la un job")}</summary>
              <div className="stack">
                <select aria-label="Job" value={jobId} onChange={(e) => target(e.target.value)}>
                  <option value="">{t("Choose a job", "Alege un job")}</option>
                  {s.jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.company} · {j.title}
                    </option>
                  ))}
                </select>
                {job && (
                  <>
                    <small>
                      {job.skills.join(" · ") || t("No skills detected.", "Nu am identificat competențe.")}
                    </small>
                    <button
                      className="secondary"
                      onClick={() => {
                        const priority = (x: string) => Number(extract(x).some((k) => job.skills.includes(k)))
                        field(
                          "skills",
                          v.skills
                            .split(/[,;\n]/)
                            .map((x) => x.trim())
                            .filter(Boolean)
                            .sort((a, b) => priority(b) - priority(a))
                            .join(", "),
                        )
                      }}
                    >
                      {t("Move relevant skills first", "Pune competențele relevante la început")}
                    </button>
                  </>
                )}
              </div>
            </details>
          )}
          <h2>{t("Personal details", "Date de contact")}</h2>
          <div className="formgrid">
            {Object.entries({
              name: t("Full name", "Nume complet"),
              title: t("Role", "Rol"),
              email: "Email",
              phone: t("Phone", "Telefon"),
              city: t("Location", "Localitate"),
              link: "GitHub / LinkedIn",
            }).map(([k, label]) => (
              <label key={k}>
                {label}
                <input maxLength={160} value={v[k] || ""} onChange={(e) => field(k, e.target.value)} />
              </label>
            ))}
          </div>
          {Object.keys(labels).map((k) => (
            <div key={k}>
              <label>
                {labels[k][+store.ro]}
                <textarea
                  rows={k === "projects" || k === "extra" ? 5 : 3}
                  placeholder={placeholders[k] || ""}
                  maxLength={k === "extra" ? 35000 : 4000}
                  value={v[k] || ""}
                  onChange={(e) => field(k, e.target.value)}
                />
              </label>
              {k === "projects" && (
                <div className="buttons">
                  {s.repos
                    .filter((r) => !v.projects?.includes(r.name))
                    .map((r) => (
                      <button
                        className="link"
                        key={r.name}
                        onClick={() =>
                          field(
                            k,
                            [
                              v[k],
                              r.name +
                                " · " +
                                Object.keys(r.langs).join(", ") +
                                (r.source ? " · github.com/" + r.source : ""),
                            ]
                              .filter(Boolean)
                              .join("\n"),
                          )
                        }
                      >
                        <Plus size={14} />
                        {r.name}
                      </button>
                    ))}
                </div>
              )}
            </div>
          ))}
          <label>
            {t("Append text from old CV (PDF / TXT)", "Adaugă text dintr-un CV vechi (PDF / TXT)")}
            <input
              type="file"
              accept=".pdf,.txt"
              disabled={busy}
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (!f) return
                wait(true)
                error("")
                try {
                  const x = await readText(f)
                  field("extra", [v.extra, x].filter(Boolean).join("\n").slice(0, 35000))
                } catch (e) {
                  error(String(e))
                } finally {
                  wait(false)
                }
              }}
            />
          </label>
          <small>
            {t(
              "Move imported text into the right sections before saving. Empty sections are hidden.",
              "Mută textul importat la secțiunile potrivite înainte să salvezi. Secțiunile goale sunt ascunse.",
            )}
          </small>
          {actions}
          {err && <p className="error">{err}</p>}
        </section>
        <div className="stack proof">
          <div className="row">
            <b>{t("Live preview", "Previzualizare")}</b>
            <small>A4 · {eng ? "EN" : "RO"}</small>
          </div>
          <article className="paper" style={{ borderTopColor: color }}>
            <div style={{ textAlign: center ? "center" : "left" }}>
              <h2 style={{ color }}>{v.name || t("Your name", "Numele tău")}</h2>
              <strong>{v.title}</strong>
              <p>{contact}</p>
            </div>
            {sections.map((x) => (
              <section key={x.name}>
                <h3 style={{ color }}>{x.name}</h3>
                <div>{x.text}</div>
              </section>
            ))}
          </article>
          <small>
            {t(
              "PDF pagination depends on text length. Check dates, links and skills before sending.",
              "Paginarea PDF depinde de lungimea textului. Verifică datele, linkurile și competențele înainte de trimitere.",
            )}
          </small>
        </div>
      </div>
    </Page>
  )
}
