import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronRight, Check, RotateCcw, BookOpen, Layers3 } from "lucide-react"
import { useApp, Bar } from "./context"
import type { Course } from "./core"
import { Figure } from "./figure"
import { definitions, studyContent } from "./study"
import { examModel, detect, type Problem } from "./visual"

import { createSet, selectTopics, titleFor, fold, isAF } from "./acexam"
import catalog from "./catalog.json"
const entries = catalog.flatMap((p) => p.years.flatMap((y) => y.rows))
export function VisualExam({
  course,
  notes,
  patch,
  materials,
  domain,
}: {
  course: Course
  notes: string
  patch: (p: Partial<Course>) => void
  materials: () => void
  domain?: string
}) {
  const {
    store: { ro },
    t,
  } = useApp()
  const [scope, source] = useState(domain ? "subject" : "all"),
    [topic, pick] = useState(""),
    [length, size] = useState(8)
  const [set, questions] = useState<Problem[]>([]),
    [step, next] = useState(0),
    [choice, choose] = useState(-1),
    [answers, mark] = useState<number[]>([])
  const top = useRef<HTMLDivElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const files = course.files || []
  const { defs, topics, matched, clean } = useMemo(() => {
    const body =
      scope === "subject"
        ? ""
        : [
            ...(scope === "all" || scope === "notes" ? [notes] : []),
            ...files.flatMap((f, i) => (scope === "all" || scope === String(i) ? [f.body] : [])),
          ].join("\n")
    const defs = definitions(body)
    const clean = studyContent(body)
    const info = detect(course.name, course.skill, clean, defs.length)
    const key =
      domain ||
      entries.find((x) => x.id === course.catalog)?.domain ||
      (isAF(course.name) ? "af" : entries.find((x) => fold(x.name) === fold(course.name))?.domain)
    return { defs, clean, ...(key ? selectTopics(key, clean, info.matched, defs.length) : info) }
  }, [scope, notes, course.files, course.skill, course.name, course.catalog, domain])
  const algorithms = domain
    ? domain === "af"
    : course.skill === "Algorithms" ||
      /algorit|algorithm|^af$/i.test(course.name) ||
      topics.some((k) => k === "prim" || k === "kruskal" || k === "union")
  const label = (k: string) => titleFor(k, ro)
  const question = set[step],
    checked = answers.length > step
  const score = answers.filter((x, i) => x === set[i]?.correct).length
  const mistakes = set.filter((q, i) => answers[i] !== q.correct)
  function scroll() {
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }))
  }
  useEffect(() => {
    if (!domain) scroll()
  }, [])
  function start(items?: Problem[]) {
    const fresh =
      items ||
      createSet(
        topic ? [topic] : topics,
        crypto.getRandomValues(new Uint32Array(1))[0],
        length,
        domain ? true : ro,
        defs,
        clean,
      )
    questions(fresh)
    mark([])
    next(0)
    choose(-1)
    scroll()
  }
  function respond() {
    if (choice < 0) return
    if (!checked) {
      const responses = [...answers, choice]
      mark(responses)
      requestAnimationFrame(() => feedback.current?.scrollIntoView({ block: "nearest" }))
      if (responses.length === set.length) {
        const result = score + Number(choice === question.correct)
        patch({
          practice: [
            {
              score: result,
              total: set.length,
              at: new Date().toISOString(),
              title: topic ? label(topic) : course.name,
            },
            ...(course.practice || []),
          ].slice(0, 12),
        })
      }
      return
    }
    next(step + 1)
    choose(-1)
    scroll()
  }
  const config = () => {
    questions([])
    mark([])
    choose(-1)
    next(0)
  }
  return (
    <div ref={top} className="visual-exam">
      {!set.length ? (
        <div className="stack">
          <div className="row wrap">
            <div>
              <h2>{t("Visual exam", "Simulare vizuală")}</h2>
              <p>
                {t(
                  domain
                    ? "Original practice in Romanian. Select one answer, then review the solution."
                    : "Choose one answer, check your reasoning and retry missed questions.",
                  "Alegi o variantă, vezi explicația și poți reface întrebările greșite.",
                )}
              </p>
            </div>
            <button className="secondary" onClick={materials}>
              <BookOpen size={16} />
              {t("My materials", "Materialele mele")}
            </button>
          </div>
          {algorithms && (
            <div className="exam-model">
              <div>
                <strong>{t("Algorithms exam sample", "Model de examen la algoritmi")}</strong>
                <p>Prim · UNION · Kruskal · {ro ? "100.000" : "100,000"} MIPS</p>
              </div>
              <button
                className="secondary"
                onClick={() => {
                  pick("")
                  start(examModel(ro, crypto.getRandomValues(new Uint32Array(1))[0]))
                }}
              >
                {t("Solve the 4 questions", "Rezolvă cele 4 grile")}
                <ChevronRight size={17} />
              </button>
            </div>
          )}
          <div className="exam-controls">
            <label>
              {t("Material", "Material")}
              <select
                value={scope}
                onChange={(e) => {
                  source(e.target.value)
                  pick("")
                }}
              >
                {(!domain || notes.trim() || files.length > 0) && (
                  <option value="all">{t("All materials", "Toate materialele")}</option>
                )}
                <option value="subject">
                  {t("General subject practice", "Antrenament general pe materie")}
                </option>
                {!!notes.trim() && <option value="notes">{t("Notes", "Notițe")}</option>}
                {files.map((f, i) => (
                  <option value={i} key={i}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Topic", "Capitol")}
              <select value={topic} onChange={(e) => pick(e.target.value)}>
                <option value="">{t("Mixed test", "Test mixt")}</option>
                {topics.map((k) => (
                  <option key={k} value={k}>
                    {label(k)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Up to", "Maximum")}
              <select value={length} onChange={(e) => size(+e.target.value)}>
                {[4, 8, 12, 20, 30, 40].map((v) => (
                  <option value={v} key={v}>
                    {v} {t("items", "grile")}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {topics.length > 0 ? (
            <>
              <div className="exam-intro">
                <div>
                  <small>
                    {matched.length
                      ? t("Topics detected in your material", "Teme detectate în material")
                      : defs.length >= 2 && topics.length === 1 && topics[0] === "concepts"
                        ? t("Definitions from your text", "Definiții din textul tău")
                        : t("Practice based on the subject", "Antrenament după materia selectată")}
                  </small>
                  <div className="tags">
                    {topics.map((k) => (
                      <button
                        key={k}
                        className={"exam-tag " + (topic === k ? "on" : "")}
                        onClick={() => pick(k === topic ? "" : k)}
                      >
                        {label(k)}
                      </button>
                    ))}
                  </div>
                  <p>
                    {matched.length
                      ? t(
                          "Topics come from your text. Practice diagrams are generated and can use numbers from the material.",
                          "Exercițiile sunt alese după temele din text. Generăm scheme noi și putem folosi date din material.",
                        )
                      : t(
                          "Practice with the selected subject or add notes for more specific topics.",
                          "Poți exersa materia selectată sau adăuga notițe pentru subiecte mai specifice.",
                        )}
                  </p>
                  {domain && (
                    <small>
                      {t(
                        "The test can be shorter when there are fewer distinct exercises.",
                        "Testul poate fi mai scurt dacă tema are puține exerciții distincte.",
                      )}
                    </small>
                  )}
                  {defs.length >= 2 && (
                    <small>
                      {defs.length}{" "}
                      {t(
                        "concepts extracted. Tests can be shorter when there are few unique items.",
                        "concepte extrase. Testul poate fi mai scurt dacă sunt puține exerciții distincte.",
                      )}
                    </small>
                  )}
                </div>
                <button className="primary" onClick={() => start()}>
                  <Layers3 size={18} />
                  {t("Start test", "Începe testul")}
                </button>
              </div>
            </>
          ) : (
            <div className="note stack">
              <strong>
                {t(
                  "Add two concepts or select a practice topic",
                  "Adaugă două concepte sau selectează o temă de studiu",
                )}
              </strong>
              <p>
                {t(
                  "Use one definition per line, for example “Entropy = measure of uncertainty”. We skip administrative text.",
                  "Scrie câte o definiție pe rând, de exemplu „Entropie = măsură a incertitudinii”. Omit informațiile administrative.",
                )}
              </p>
              <button className="secondary" onClick={materials}>
                {t("Add notes", "Adaugă notițe")}
              </button>
            </div>
          )}
          {course.practice?.length ? (
            <details>
              <summary>
                {t("Recent results", "Ultimele rezultate")} · {course.practice[0].score}/
                {course.practice[0].total}
              </summary>
              {course.practice.map((p, i) => (
                <div className="row exam-log" key={i}>
                  <span>
                    {p.title} · {new Date(p.at).toLocaleDateString(ro ? "ro-RO" : "en-GB")}
                  </span>
                  <b>
                    {p.score}/{p.total}
                  </b>
                </div>
              ))}
            </details>
          ) : null}
        </div>
      ) : question ? (
        <div className="stack">
          <div className="row wrap">
            <b>
              {label(question.topic)} · {step + 1} / {set.length}
            </b>
            <button className="link" onClick={config}>
              {t("Exit test", "Ieși din test")}
            </button>
          </div>
          <Bar val={(100 * answers.length) / set.length} />
          <div className="exam-sheet">
            <h3>{question.prompt}</h3>
            <div className="exam-diagram">
              <Figure pic={question.picture} ro={ro} />
            </div>
            <fieldset disabled={checked}>
              <legend>{t("Select one answer", "Alege o singură variantă")}</legend>
              <div
                className={
                  "exam-choices " +
                  (question.choices.every((x) => typeof x !== "string" || x.length < 16) ? "two" : "")
                }
              >
                {question.choices.map((x, i) => (
                  <label
                    key={i}
                    className={
                      "exam-option " +
                      (checked
                        ? question.correct === i
                          ? "yes"
                          : choice === i
                            ? "no"
                            : ""
                        : choice === i
                          ? "selected"
                          : "")
                    }
                  >
                    <input
                      type="radio"
                      name="exam-option"
                      checked={choice === i}
                      onChange={() => choose(i)}
                    />
                    <b>{"ABCD"[i]}.</b>
                    {typeof x === "string" ? <span>{x}</span> : <Figure pic={x} ro={ro} />}
                    {checked && i === question.correct && <Check size={19} />}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          {checked && (
            <div
              ref={feedback}
              role="status"
              className={"exam-feedback " + (choice === question.correct ? "good" : "bad")}
            >
              <strong>
                {choice === question.correct
                  ? t("Correct", "Corect")
                  : t("Correct answer", "Răspuns corect") + " · " + "ABCD"[question.correct]}
              </strong>
              <p>{question.why}</p>
            </div>
          )}
          <div className="row wrap">
            <b>
              {t("Score", "Scor")} · {score}/{answers.length}
            </b>
            <button className="primary" disabled={choice === -1} onClick={respond}>
              {!checked
                ? t("Check answer", "Verifică răspunsul")
                : step === set.length - 1
                  ? t("See results", "Vezi rezultatul")
                  : t("Next question", "Întrebarea următoare")}
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="stack">
          <h2>
            {t("Final score", "Scor final")} · {score}/{set.length} ({Math.round((100 * score) / set.length)}
            %)
          </h2>
          <Bar val={(100 * score) / set.length} />
          <div className="buttons">
            {!!mistakes.length && (
              <button className="primary" onClick={() => start(mistakes)}>
                <RotateCcw />
                {t("Retry mistakes", "Refă greșelile")} ({mistakes.length})
              </button>
            )}
            <button className="secondary" onClick={() => start()}>
              {t("New questions", "Întrebări noi")}
            </button>
            <button className="link" onClick={config}>
              {t("Test settings", "Setări test")}
            </button>
          </div>
          {set.map((q, i) => (
            <details key={i}>
              <summary>
                {i + 1}. {label(q.topic)} ·{" "}
                {q.correct === answers[i] ? t("Correct", "Corect") : t("Review", "De repetat")}
              </summary>
              <p>{q.prompt}</p>
              <div className="exam-diagram">
                <Figure pic={q.picture} ro={ro} />
              </div>
              <b>
                {t("Your choice", "Ai ales")} {"ABCD"[answers[i]]} · {t("Correct", "Corect")}{" "}
                {"ABCD"[q.correct]}
              </b>
              <p>{q.why}</p>
            </details>
          ))}
        </div>
      )}
    </div>
  )
}
