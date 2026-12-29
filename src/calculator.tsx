import { useState } from "react"
import { ListPlus, Plus, Trash2, Calculator as CalculatorIcon } from "lucide-react"
import { Dialog, useApp } from "./context"
import {
  decimal,
  groups,
  result,
  partsResult,
  totals,
  emptyBook,
  type Subject,
  type Mark,
  type Part,
} from "./grades"

const rules = "https://utcluj.ro/storage/documents/2026/07/01KWE6QC6DEF0RFX3J1GJFQSFK.pdf#page=23"
function useNumbers() {
  const {
    store: { ro },
  } = useApp()
  return (n: number | null) =>
    n === null
      ? "—"
      : n.toLocaleString(ro ? "ro-RO" : "en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function Breakdown({
  course,
  mark,
  close,
  save,
}: {
  course: Subject
  mark: Mark | undefined
  close: () => void
  save: (m: Mark) => void
}) {
  const { t, s } = useApp(),
    fmt = useNumbers()
  const af = course.id === "CALC-2-16"
  const old = s.courses.find((x) => x.catalog === course.id)?.grades
  const [parts, set] = useState<Part[]>(() => {
    if (mark?.parts?.length) return mark.parts
    if (old?.length)
      return old.map((p) => ({ name: p.name, weight: String(p.weight), grade: String(p.grade) }))
    const exam = { name: t("Exam", "Examen"), grade: "", weight: af ? "50" : "", min: af ? "5" : "" }
    const lab = { name: t("Lab", "Laborator"), grade: "", weight: af ? "30" : "" }
    return af ? [exam, lab, { name: t("Midterm", "Parțial"), grade: "", weight: "20" }] : [exam, lab]
  })
  function change(i: number, patch: Partial<Part>) {
    set(parts.map((p, j) => (j === i ? { ...p, ...patch } : p)))
  }
  const res = partsResult(parts),
    entered = parts.some((x) => x.grade.trim())
  const okay = parts.length > 0 && res.valid && res.weight === 100 && parts.every((x) => x.name.trim())
  const input = (i: number, key: "grade" | "weight" | "min", label: string, placeholder: string) => {
    const value = parts[i][key] || ""
    return (
      <label>
        {label}
        <input
          type="text"
          inputMode="decimal"
          maxLength={6}
          placeholder={placeholder}
          value={value}
          aria-invalid={
            !!value && decimal(value, key === "weight" ? 0.01 : 0, key === "weight" ? 100 : 10) === null
          }
          onChange={(e) => change(i, { [key]: e.target.value })}
        />
      </label>
    )
  }
  return (
    <Dialog wide title={t("Course average", "Media materiei")} close={close}>
      <div className="stack grade-edit">
        <div className="row wrap">
          <strong>
            {course.name} · {course.credits} ECTS
          </strong>
          {course.sheet && (
            <a href={course.sheet} target="_blank" rel="noopener noreferrer" className="link">
              {t("Course syllabus", "Fișa disciplinei")}
            </a>
          )}
        </div>
        <p>
          {af
            ? t(
                "The syllabus uses 50% exam, 30% lab and 20% midterm. The lab assignments, lab test and final exam must each meet the minimum of 5. Check lab eligibility separately.",
                "Fișa prevede 50% examen, 30% laborator și 20% parțial. Temele de laborator, colocviul și examenul final cer fiecare minimum 5. Verifică separat condițiile de laborator.",
              )
            : t(
                "Use the weights from your syllabus. Add a minimum only when it is a separate passing requirement.",
                "Introdu ponderile din fișa disciplinei. Completează minimul doar când există o condiție separată de promovare.",
              )}
        </p>
        {parts.map((p, i) => (
          <div className="part-fields" key={i}>
            <label>
              {t("Component", "Evaluare")}
              <input
                maxLength={60}
                value={p.name}
                onChange={(e) => change(i, { name: e.target.value })}
                placeholder={t("Project", "Proiect")}
              />
            </label>
            {input(i, "grade", t("Grade", "Notă"), "0–10")}
            {input(i, "weight", t("Weight %", "Pondere %"), "%")}
            {input(i, "min", t("Min. (optional)", "Minim (opțional)"), "—")}
            <button
              className="icon"
              aria-label={t("Remove component ", "Elimină evaluarea ") + (i + 1)}
              onClick={() => set(parts.filter((_, j) => i !== j))}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <div className="row wrap">
          <button
            className="link flex"
            disabled={parts.length >= 20}
            onClick={() => set([...parts, { name: "", grade: "", weight: "" }])}
          >
            <Plus size={16} />
            {t("Add component", "Adaugă evaluare")}
          </button>
          <strong>
            {t("Total weight", "Pondere totală")} · {res.weight}%
          </strong>
        </div>
        <div className="grade-feedback" aria-live="polite">
          {!okay ? (
            <p>
              {t(
                "Name every component. Use grades from 0 to 10 and positive weights totaling 100%.",
                "Dă un nume fiecărei evaluări. Folosește note de la 0 la 10 și ponderi pozitive care însumează 100%.",
              )}
            </p>
          ) : (
            <>
              <strong>
                {res.average === null
                  ? t("Average so far", "Media până acum")
                  : t("Estimated grade", "Nota estimată")}{" "}
                · {fmt(res.partial)}
              </strong>
              <p>
                {res.average === null
                  ? t(
                      "Missing grades are ignored. The course enters the annual estimate once all grades are filled.",
                      "Notele lipsă sunt ignorate. Materia intră în estimarea anuală când ai completat toate notele.",
                    )
                  : parts.map((p) => p.grade + " × " + p.weight + "%").join(" + ") + " = " + fmt(res.average)}
              </p>
              {res.blocked && (
                <p className="grade-warn">
                  {t(
                    "A required minimum was not met. No credits awarded in this estimate.",
                    "Un prag minim nu a fost atins. Estimarea acordă zero credite.",
                  )}
                </p>
              )}
            </>
          )}
          {mark?.final && (
            <p>
              {t(
                "The recorded final grade takes priority. Clear it to use this estimate.",
                "Nota finală introdusă are prioritate. Selectează „—” în tabel pentru a folosi estimarea.",
              )}
            </p>
          )}
        </div>
        <div className="row wrap">
          {mark?.parts?.length ? (
            <button
              className="link"
              onClick={() => {
                if (
                  confirm(t("Remove the saved breakdown?", "Ștergi evaluările salvate la această materie?"))
                )
                  save({ final: mark.final })
              }}
            >
              {t("Remove breakdown", "Șterge evaluările")}
            </button>
          ) : (
            <button className="secondary" onClick={close}>
              {t("Cancel", "Anulează")}
            </button>
          )}
          <button className="primary" disabled={!okay || !entered} onClick={() => save({ ...mark, parts })}>
            {t("Save components", "Salvează evaluările")}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
export function Calculator({ data }: { data: { plan: string; rows: Subject[] } }) {
  const { s, t, update, store } = useApp(),
    fmt = useNumbers()
  const book = s.marks || emptyBook
  const [edit, show] = useState<Subject>()
  const list = groups(data.rows, book.options)
  const year = totals(list, book)
  function save(id: string, mark: Mark) {
    const records = { ...book.records }
    if (mark.final || mark.parts?.length) records[id] = mark
    else delete records[id]
    update({ marks: { ...book, records } })
  }
  return (
    <div className="stack gradebook">
      {store.demo && (
        <small>
          {t(
            "These entries are separate from your personal profile.",
            "Notele din profilul demo sunt separate de profilul tău personal.",
          )}
        </small>
      )}
      <div className="grade-report" aria-live="polite">
        <div>
          <span>
            {year.complete
              ? t("Final annual average", "Media finală anuală")
              : t("Provisional annual average", "Media anuală provizorie")}
          </span>
          <strong>{fmt(year.annual)}</strong>
          <small>
            {fmt(year.points)} / 60 ·{" "}
            {year.estimated ? t("Estimate", "Estimare") : t("UTCN score", "Punctaj UTCN")}
          </small>
        </div>
        <div>
          <span>{t("Weighted average", "Media ponderată")}</span>
          <strong>{fmt(year.average)}</strong>
          <small>{t("Passed courses only", "Doar materii promovate")}</small>
        </div>
        <div>
          <span>{t("Earned credits", "Credite obținute")}</span>
          <strong>
            {year.earned} <em>/ {year.planned}</em>
          </strong>
          <small>
            {t("Missing results", "Rezultate lipsă")} · {year.missing}
          </small>
        </div>
      </div>
      <div className="grade-help">
        <p>
          {t(
            "Enter a final grade or use Components to estimate one. A final grade overrides the estimate.",
            "Introdu nota finală sau alege Evaluări ca să o estimezi. Nota finală are prioritate față de estimare.",
          )}
        </p>
        {!!year.estimated && (
          <p className="grade-warn">
            {t(
              "Provisional results include unrounded estimates",
              "Rezultatele provizorii includ estimări nerotunjite",
            )}{" "}
            · {year.estimated}
          </p>
        )}
        {!!year.failed && (
          <p className="grade-warn">
            {t("Failed courses", "Materii nepromovate")} · {year.failed}
          </p>
        )}
        <details>
          <summary>{t("How the averages work", "Cum se calculează mediile")}</summary>
          <div className="stack">
            <p>
              {t(
                "For each passed course multiply its grade by its credits. The current weighted average divides the sum by earned credits. The UTCN annual ranking score divides the same sum by 60, even when grades are missing or courses failed. It is provisional until every result is final.",
                "Pentru fiecare materie promovată înmulțim nota cu creditele. Împărțim suma la creditele obținute pentru media ponderată și la 60 pentru punctajul anual UTCN. Punctajul este provizoriu până completezi toate rezultatele finale.",
              )}
            </p>
            <p>
              {t(
                "An 8 for 6 credits and a 10 for 4 give (8 × 6 + 10 × 4) / 10 = 8.80. Grades below 5 and Fail yield zero credits. Pass is scored as 10. Only required courses and selected electives count. Extra courses and the separate degree defense are excluded.",
                "Cu 8 la 6 credite și 10 la 4 credite, media este (8 × 6 + 10 × 4) / 10 = 8,80. Notele sub 5 și calificativul Respins aduc zero credite. Admis valorează 10. Intră disciplinele obligatorii și opționalele alese. Excludem facultativele și susținerea diplomei sau disertației.",
              )}
            </p>
            <p>
              {t(
                "Check component minima and rounding against your syllabus. Figures are estimates for planning.",
                "Verifică pragurile și rotunjirea din fișa disciplinei. Rezultatele calculatorului sunt orientative.",
              )}
            </p>
            <div className="buttons">
              <a className="link" href={rules} target="_blank" rel="noopener noreferrer">
                {t("ECTS rules 2026–27 · Art. 12.8", "Regulament ECTS 2026–2027 · art. 12.8")}
              </a>
              <a className="link" href={data.plan} target="_blank" rel="noopener noreferrer">
                {t("Study plan", "Plan de învățământ")}
              </a>
            </div>
          </div>
        </details>
      </div>
      {[1, 2].map((sem) => {
        const rows = list.filter((g) => g.semester === sem),
          sum = totals(rows, book)
        return (
          <section className="card grade-period" key={sem}>
            <div className="row wrap">
              <h2>
                {t("Semester ", "Semestrul ")}
                {sem}
              </h2>
              <span>
                {t("Weighted average", "Media ponderată")} <b>{fmt(sum.average)}</b> · {sum.earned}/
                {sum.planned} ECTS
              </span>
            </div>
            <div className="grade-line grade-head">
              <span>{t("Subject", "Materie")}</span>
              <span>ECTS</span>
              <span>{t("Final grade", "Notă finală")}</span>
              <span>{t("Course average", "Media materiei")}</span>
            </div>
            {rows.map((g) => {
              const x = g.subject,
                m = x ? book.records[x.id] : undefined,
                note = result(m),
                partial = m?.parts && partsResult(m.parts)
              return (
                <div key={g.key} className="grade-line">
                  <div className="grade-title">
                    {g.choices.length > 1 ? (
                      <select
                        aria-label={t("Elective ", "Opțional ") + g.key}
                        value={x?.id || ""}
                        onChange={(e) =>
                          update({
                            marks: { ...book, options: { ...book.options, [g.key]: e.target.value } },
                          })
                        }
                      >
                        <option value="">{t("Choose your elective", "Alege opționalul")}</option>
                        {g.choices.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <strong>{x?.name}</strong>
                    )}
                    {x && (
                      <small className={note.value !== null && !note.passed ? "grade-warn" : ""}>
                        {note.value !== null
                          ? (note.estimated ? t("Estimate", "Estimare") + " · " : "") +
                            (note.passed
                              ? fmt(note.value) + " × " + g.credits + " = " + fmt(note.value * g.credits)
                              : t("Not passed · 0 ECTS", "Nepromovată · 0 ECTS"))
                          : partial?.partial != null
                            ? t("Partial average ", "Media parțială ") + fmt(partial.partial)
                            : ""}
                      </small>
                    )}
                  </div>
                  <span className="grade-credits">
                    {g.credits}
                    <span> ECTS</span>
                  </span>
                  <select
                    aria-label={t("Final grade for ", "Nota finală la ") + (x?.name || g.key)}
                    value={m?.final || ""}
                    disabled={!x}
                    onChange={(e) => x && save(x.id, { ...m, final: e.target.value })}
                  >
                    <option value="">—</option>
                    {Array.from({ length: 10 }, (_, i) => (
                      <option key={i} value={10 - i}>
                        {10 - i}
                      </option>
                    ))}
                    <option value="A">{t("Pass", "Admis")}</option>
                    <option value="R">{t("Fail", "Respins")}</option>
                  </select>
                  <button
                    className="grade-parts"
                    disabled={!x}
                    aria-label={t("Components for ", "Evaluări la ") + (x?.name || g.key)}
                    onClick={() => show(x)}
                  >
                    {m?.parts ? (
                      <>
                        <CalculatorIcon size={16} />
                        {fmt(partial?.average ?? partial?.partial ?? null)}
                      </>
                    ) : (
                      <>
                        <ListPlus size={18} />
                        {t("Components", "Evaluări")}
                      </>
                    )}
                  </button>
                </div>
              )
            })}
          </section>
        )
      })}
      {edit && (
        <Breakdown
          course={edit}
          mark={book.records[edit.id]}
          close={() => show(undefined)}
          save={(m) => {
            save(edit.id, m)
            show(undefined)
          }}
        />
      )}
    </div>
  )
}
