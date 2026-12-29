import React, { useState } from "react"
import { Download } from "lucide-react"
import { Page, useApp } from "./context"
import { record, student } from "./core"
import { readText } from "./analysis"
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export function Profile() {
  const { store, t, save, go, toast, arg, cloud } = useApp()
  const start = arg === "start",
    s = store.personal
  const [cv, set] = useState(s.cv),
    [name, filename] = useState(s.cvName),
    [error, err] = useState(""),
    [busy, wait] = useState(false)
  const labels = {
    name: t("Full name", "Nume complet"),
    school: t("University / faculty", "Universitate / facultate"),
    major: t("Specialization", "Specializare"),
    year: t("Year of study", "An de studiu"),
    goal: t("Career goal", "Obiectiv profesional"),
    location: t("Cities or remote", "Orașe sau remote"),
    companies: t("Preferred companies", "Companii preferate"),
    interests: t("Interests", "Domenii de interes"),
    experience: t("Experience level", "Nivel de experiență"),
    hours: t("Study hours per week", "Ore de studiu săptămânal"),
    github: t("GitHub username or URL", "Utilizator sau URL GitHub"),
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    if (!d.name.trim() || !d.goal.trim())
      return err(t("Fill in your name and goal.", "Completează numele și obiectivul."))
    const profile = { ...s.profile, ...d, name: d.name.trim(), hours: +d.hours }
    save({
      demo: false,
      personal: record(s, { profile, cv, cvName: name, draft: cv !== s.cv ? undefined : s.draft }),
    })
    toast(cloud === "guest" ? t("Temporary profile", "Profil temporar") : t("Profile saved", "Profil salvat"))
    go("home")
  }
  return (
    <Page
      title={start ? t("Set up your profile", "Configurează-ți profilul") : t("Settings", "Setări")}
      desc={
        store.demo
          ? t(
              "This form creates your personal profile, separate from the demo.",
              "Acest formular creează profilul personal, separat de demo.",
            )
          : t("Your profile shapes your recommendations.", "Recomandările pornesc de la profilul tău.")
      }
    >
      <div className="dashgrid profile">
        <form onSubmit={submit} className="card pad stack">
          <h2>{t("Personal profile", "Profil personal")}</h2>
          <div className="formgrid">
            {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
              <label key={k}>
                {labels[k]}
                <input
                  maxLength={k === "name" ? 55 : 140}
                  required={["name", "goal", "hours"].includes(k)}
                  type={k === "hours" ? "number" : "text"}
                  min="1"
                  max="90"
                  name={k}
                  defaultValue={s.profile[k]}
                  placeholder={
                    (
                      {
                        major: "Computer Science",
                        school: "Automatică și Calculatoare",
                        companies: "Google, Bosch",
                        interests: "C++, Embedded, Linux",
                        github: "octocat",
                      } as any
                    )[k]
                  }
                />
              </label>
            ))}
            <label>
              {t("CV (optional)", "CV (opțional)")}
              <input
                type="file"
                accept=".pdf,.txt"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  wait(true)
                  err("")
                  try {
                    set(await readText(f))
                    filename(f.name)
                  } catch (ex) {
                    err(String(ex))
                  } finally {
                    wait(false)
                  }
                }}
              />
            </label>
          </div>
          {name && (
            <small>
              {name} · {cv.length} {t("characters", "caractere")}
            </small>
          )}
          {error && <p className="error">{error}</p>}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "…" : t("Save profile", "Salvează profilul")}
          </button>
        </form>
        <div className="stack">
          <div className="card pad stack">
            <h2>{t("Preferences", "Preferințe")}</h2>
            <label>
              {t("Language", "Limbă")}
              <select value={store.ro ? "ro" : "en"} onChange={(e) => save({ ro: e.target.value === "ro" })}>
                <option value="en">English</option>
                <option value="ro">Română</option>
              </select>
            </label>
            <small>
              {cloud === "online"
                ? t("Cloud sync enabled", "Sincronizare activă")
                : t("Temporary session", "Sesiune temporară")}{" "}
            </small>
            <p>
              {t(
                "The text extracted from your CV and course files is saved with your profile. Grades and practice results are also saved. GitHub publishing sends the selected files to your own account.",
                "Textul din CV și cursuri se salvează în profil. Se păstrează și notele și rezultatele simulărilor. Publicarea pe GitHub trimite fișierele selectate în contul tău.",
              )}
            </p>
            <button
              className="secondary"
              onClick={() => download("CareerOS.json", JSON.stringify(s, null, 2))}
            >
              <Download />
              {t("Export personal data", "Exportă datele personale")}
            </button>
            <button
              className="secondary"
              onClick={() => {
                save({ demo: !store.demo })
                go("home")
              }}
            >
              {store.demo
                ? t("Open personal profile", "Deschide profilul personal")
                : t("Explore demo", "Deschide demo")}
            </button>
            <button
              className="link"
              onClick={() => {
                if (
                  confirm(
                    t(
                      "Reset your personal profile? This leaves your GitHub repositories unchanged.",
                      "Resetezi profilul și progresul personal? Proiectele din GitHub rămân intacte.",
                    ),
                  )
                ) {
                  save({ personal: student(), demo: true })
                  go("home")
                }
              }}
            >
              {t("Reset personal profile", "Resetează profilul personal")}
            </button>
            {store.demo && (
              <button
                className="link"
                onClick={() => {
                  if (confirm(t("Reset demo changes?", "Resetezi datele demo?"))) {
                    save({ sample: student(true) })
                    go("home")
                  }
                }}
              >
                {t("Reset demo", "Resetează datele demo")}
              </button>
            )}
          </div>
        </div>
      </div>
    </Page>
  )
}
