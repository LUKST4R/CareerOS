import { useState } from "react"
import { BookOpenCheck, CalculatorIcon, Search, Trash2 } from "lucide-react"
import { Dialog, Page, useApp } from "./context"
import type { Course } from "./core"
import catalog from "./catalog.json"
import { fold, isAF, plans } from "./acexam"
import { VisualExam } from "./exam"
import { readText } from "./analysis"
import { Calculator } from "./calculator"
const subjects = catalog.flatMap((p) =>
  p.years.flatMap((y, i) =>
    y.rows.map((x) => ({
      ...x,
      program: p.id,
      degree: p.name,
      year: i + 1,
      plan: y.plan,
      search: fold(x.name + " " + p.name + " " + p.id + " " + x.domain),
    })),
  ),
)
type Entry = (typeof subjects)[number]
const resources: Record<string, [string, string]> = {
  af: [
    "MIT · 6.006",
    "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/pages/lecture-notes/",
  ],
  os: ["OSTEP", "https://pages.cs.wisc.edu/~remzi/OSTEP/"],
  oss: ["OSTEP", "https://pages.cs.wisc.edu/~remzi/OSTEP/"],
  circuits: ["All About Circuits", "https://www.allaboutcircuits.com/textbook/"],
  analog: ["All About Circuits", "https://www.allaboutcircuits.com/textbook/"],
}
export function Catalogue() {
  const { s, t, update, arg } = useApp()
  const [grades, calculate] = useState(arg === "grades")
  const [material, setMaterial] = useState(false)
  const [revision, resetExam] = useState(0)
  const current =
    subjects.find((x) => x.id === arg) ||
    (arg ? subjects.find((x) => fold(x.name) === fold(arg) || (isAF(arg) && x.domain === "af")) : undefined)
  const [program, select] = useState(current?.program || s.studyProgram || "CALC"),
    [year, study] = useState(current?.year || s.studyYear || 1),
    [sem, limit] = useState(0),
    [search, find] = useState(""),
    [course, pick] = useState<Entry | undefined>(current)
  const programData = catalog.find((p) => p.id === program) || catalog[0]
  const query = fold(search)
  const rows = subjects.filter((x) =>
    query
      ? query.split(" ").every((part) => (part === "af" ? x.domain === "af" : x.search.includes(part)))
      : x.program === program && x.year === year && (!sem || sem === x.semester),
  )
  const recent = subjects.find((x) => x.id === s.lastSubject) || subjects.find((x) => x.id === "CALC-2-16")!
  function open(x: Entry) {
    pick(x)
    select(x.program)
    study(x.year)
    if (x.semester !== sem) limit(0)
    update({ studyProgram: x.program, studyYear: x.year, lastSubject: x.id })
    window.scrollTo(0, 0)
  }
  function linked(x: Entry) {
    return (
      s.courses.find((c) => c.catalog === x.id) ||
      s.courses.find(
        (c) => !c.catalog && (fold(c.name) === fold(x.name) || (x.domain === "af" && isAF(c.name))),
      )
    )
  }
  function courseFor(x: Entry): Course {
    const c = linked(x)
    return (
      c || {
        catalog: x.id,
        name: x.name,
        credits: x.credits,
        content: "",
        date: "",
        skill: x.domain === "af" ? "Algorithms" : x.domain === "c" ? "C" : "Other",
        practice: s.examLog?.[x.id],
      }
    )
  }
  const label = (x: Entry) => x.program + " · " + t("Year ", "An ") + x.year + " · Sem. " + x.semester
  const link = (text: string, url: string) => (
    <a className="link flex" target="_blank" rel="noopener noreferrer" href={url}>
      {text}
    </a>
  )
  if (course) {
    const item = courseFor(course),
      added = !!linked(course),
      more = resources[course.domain]
    function editMaterials(p: Partial<Course>) {
      resetExam((r) => r + 1)
      const changed = { ...item, ...p, catalog: course!.id, id: item.id || crypto.randomUUID() }
      update({ courses: added ? s.courses.map((c) => (c === item ? changed : c)) : [...s.courses, changed] })
    }
    return (
      <div className="stack school">
        <div className="row wrap">
          <button
            className="link flex"
            onClick={() => {
              pick(undefined)
              window.scrollTo(0, 0)
            }}
          >
            {t("All subjects", "Toate materiile")}
          </button>
          <button
            className="secondary"
            onClick={() => {
              pick(undefined)
              calculate(true)
              find("")
              window.scrollTo(0, 0)
            }}
          >
            <CalculatorIcon size={17} />
            {t("Grade calculator", "Calculator de medii")}
          </button>
        </div>
        <div className="school-title">
          <small>
            {label(course)} · {course.credits} ECTS
          </small>
          <h1>{course.name}</h1>
          <div className="buttons">
            {link(t("Study plan", "Plan de învățământ") + " 2026–2027", course.plan)}
            {course.sheet && link(t("Subject sheet", "Fișa disciplinei"), course.sheet)}
            {more && link(...more)}
          </div>
        </div>
        {material && <Materials item={item} close={() => setMaterial(false)} save={editMaterials} />}
        <section className="card pad">
          <VisualExam
            key={course.id + "-" + revision}
            domain={course.domain}
            course={item}
            notes={item.notes ?? item.content}
            materials={() => setMaterial(true)}
            patch={(p) => {
              if (p.practice?.length)
                update({
                  lastSubject: course.id,
                  studyProgram: course.program,
                  studyYear: course.year,
                  examCount: (s.examCount || 0) + 1,
                  examLog: { ...s.examLog, [course.id]: p.practice },
                  ...(added ? { courses: s.courses.map((c) => (c === item ? { ...c, ...p } : c)) } : {}),
                })
            }}
          />
        </section>
        <small>
          {t(
            "Original practice sets in Romanian, not official exams. Topics may overlap across courses.",
            "Exerciții originale de antrenament, neoficiale. Materiile înrudite pot folosi exerciții comune.",
          )}
        </small>
      </div>
    )
  }
  const tab = (v: boolean) => {
    calculate(v)
    find("")
    limit(0)
    window.scrollTo(0, 0)
  }
  return (
    <Page
      title={t("UTCN exams", "Grile UTCN")}
      desc={t(
        "Automation and Computer Science · Study plans for 2026–2027",
        "Automatică și Calculatoare · Planuri de învățământ 2026–2027",
      )}
    >
      <div className="school stack">
        <div className="grade-tabs">
          <button aria-pressed={!grades} onClick={() => tab(false)}>
            <BookOpenCheck size={18} />
            {t("Practice tests", "Simulări")}
          </button>
          <button aria-pressed={grades} onClick={() => tab(true)}>
            <CalculatorIcon size={18} />
            {t("Grade calculator", "Calculator de medii")}
          </button>
        </div>
        {!grades && (
          <button className="school-feature" onClick={() => open(recent)}>
            <BookOpenCheck size={30} />
            <div>
              <small>
                {s.lastSubject
                  ? t("Last opened", "Ultima materie deschisă")
                  : t("Try an exam", "Încearcă o simulare")}{" "}
                · {plans[recent.domain].length} {t("topics", "teme")}
              </small>
              <strong>{recent.name}</strong>
            </div>
          </button>
        )}
        <section className="card pad stack">
          {!grades && (
            <label className="course-search">
              <Search size={18} />
              <input
                aria-label={t("Search all programs", "Caută în toate programele")}
                placeholder={t(
                  "Search all programs by subject, e.g. AF",
                  "Caută în toate programele, de exemplu AF sau Analiză",
                )}
                type="search"
                value={search}
                onChange={(e) => find(e.target.value)}
              />
            </label>
          )}
          {query ? (
            <div className="row">
              <small>{t("Across all programs and years", "În toate programele și toți anii")}</small>
              <button className="link" onClick={() => find("")}>
                {t("Clear search", "Șterge căutarea")}
              </button>
            </div>
          ) : (
            <div className={grades ? "school-filters averages-filters" : "school-filters"}>
              <label>
                {t("Study program", "Program de studiu")}
                <select
                  value={program}
                  onChange={(e) => {
                    select(e.target.value)
                    study(1)
                    limit(0)
                    update({ studyProgram: e.target.value, studyYear: 1 })
                  }}
                >
                  {[4, 2].map((n) => (
                    <optgroup key={n} label={n === 4 ? t("Bachelor", "Licență") : t("Master", "Masterat")}>
                      {catalog
                        .filter((p) => p.years.length === n)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} · {p.id}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label>
                {t("Year", "An")}
                <select
                  value={year}
                  onChange={(e) => {
                    study(+e.target.value)
                    update({ studyProgram: program, studyYear: +e.target.value })
                  }}
                >
                  {programData.years.map((_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
              {!grades && (
                <label>
                  {t("Semester", "Semestru")}
                  <select value={sem} onChange={(e) => limit(+e.target.value)}>
                    <option value="0">{t("Both", "Ambele")}</option>
                    <option>1</option>
                    <option>2</option>
                  </select>
                </label>
              )}
            </div>
          )}
        </section>
        {grades ? (
          <Calculator key={program + "-" + year} data={programData.years[year - 1]} />
        ) : (
          <>
            <div className="row wrap">
              <h2>
                {rows.length} {t("matches", "rezultate")}
              </h2>
              {link(t("UTCN sources", "Surse UTCN"), "https://ac.utcluj.ro/planuri-de-invatamant.html")}
            </div>
            <small>
              {t(
                "Practice in Romanian. Courses can share topics. Practical activities have skills exercises. These are not official exam questions.",
                "Grile originale în română pentru pregătire, fără statut oficial. Materiile înrudite pot avea teme comune. La activități practice exersezi competențe utile.",
              )}
            </small>
            <div className="school-two">
              {rows.map((x) => {
                const last = courseFor(x).practice?.[0]
                return (
                  <button key={x.id} className="card subject-pick" onClick={() => open(x)}>
                    <div>
                      <small>
                        {label(x)}
                        {x.kind !== "OB"
                          ? " · " +
                            (x.kind === "OP" ? t("Elective", "Opțională") : t("Optional", "Facultativă"))
                          : ""}
                      </small>
                      <strong>{x.name}</strong>
                      <span>
                        {plans[x.domain].length} {t("topics", "teme")} · {x.credits} ECTS{" "}
                        {last && " · " + t("Last result ", "Ultimul scor ") + last.score + "/" + last.total}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
            {!rows.length && (
              <p className="note">
                {t("Try fewer words or change filters.", "Încearcă mai puține cuvinte sau schimbă filtrele.")}
              </p>
            )}
          </>
        )}
      </div>
    </Page>
  )
}
function Materials({
  item,
  save,
  close,
}: {
  item: Course
  save: (patch: Partial<Course>) => void
  close: () => void
}) {
  const { t, s } = useApp()
  const [notes, edit] = useState(item.notes ?? item.content),
    [files, add] = useState(item.files || [])
  const [busy, wait] = useState(false),
    [error, fail] = useState("")
  async function include(list: File[]) {
    if (!list.length) return
    wait(true)
    fail("")
    try {
      const next = files.slice()
      if (files.length + list.length > 10)
        throw Error(t("Up to 10 files per subject.", "Maximum 10 fișiere la o materie."))
      for (const f of list) {
        const body = await readText(f, undefined, true)
        if (!body.trim()) throw Error(t("No selectable text in ", "Nu există text selectabil în ") + f.name)
        next.push({ name: f.name, body })
      }
      if (
        new TextEncoder().encode(JSON.stringify(s.courses) + JSON.stringify(next.slice(files.length)))
          .length > 550000
      )
        throw Error(t("Remove older materials first.", "Elimină materiale mai vechi înainte de încărcare."))
      add(next)
    } catch (e) {
      fail(String(e))
    } finally {
      wait(false)
    }
  }
  return (
    <Dialog title={t("My materials", "Materialele mele")} close={close}>
      <div className="stack">
        <b>{item.name}</b>
        <label>
          {t("Notes", "Notițe")}
          <textarea rows={6} maxLength={70000} value={notes} onChange={(e) => edit(e.target.value)} />
        </label>
        <label>
          {t("Course files", "Fișiere de curs")}
          <input
            type="file"
            multiple
            accept=".txt,.pdf,.md"
            disabled={busy}
            onChange={(e) => {
              void include(Array.from(e.target.files || []))
              e.target.value = ""
            }}
          />
        </label>
        <small>
          {t(
            "PDF with selectable text, TXT or MD. Only extracted text is saved. Choose the material in the test settings.",
            "PDF cu text selectabil, TXT sau MD. Se salvează doar textul extras. Alege materialul în setările simulării.",
          )}
        </small>
        {files.map((f, i) => (
          <div className="row" key={i}>
            <span>{f.name}</span>
            <button
              className="icon"
              aria-label={t("Remove ", "Elimină ") + f.name}
              disabled={busy}
              onClick={() => add(files.filter((_, k) => k !== i))}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            save({ files, notes, content: "" })
            close()
          }}
        >
          {busy ? t("Reading…", "Se citește…") : t("Save materials", "Salvează materialele")}
        </button>
      </div>
    </Dialog>
  )
}
