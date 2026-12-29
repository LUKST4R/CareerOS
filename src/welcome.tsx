import { BookOpenCheck, Calculator, BriefcaseBusiness, FileText, FolderKanban } from "lucide-react"
import { useApp, Git } from "./context"

export function Welcome() {
  const { t, go, s, store } = useApp()
  const name = !store.demo && s.profile.name.trim().split(/\s/)[0]
  const links = [
    {
      key: "cv",
      icon: FileText,
      title: "CV Maker",
      text: t("Edit your CV and export a PDF.", "Creează un CV și descarcă-l în PDF."),
    },
    {
      key: "jobs",
      icon: BriefcaseBusiness,
      title: t("Job matches", "Joburi"),
      text: t("Find open jobs and internships.", "Caută posturi și stagii de practică."),
    },
    {
      key: "projects",
      icon: FolderKanban,
      title: t("Projects", "Proiecte"),
      text: t("Organize your portfolio.", "Organizează-ți portofoliul."),
    },
    {
      key: "github",
      icon: Git,
      title: t("Publish to GitHub", "Publică pe GitHub"),
      text: t("Upload a project with a README.", "Încarcă un proiect cu README."),
    },
  ]
  return (
    <section className="start-page">
      <h1>
        {name ? t("Hello, ", "Salut, ") + name + "!" : t("Welcome to ", "Bine ai venit în ")}
        {!name && (
          <>
            Career<span>OS</span>
          </>
        )}
      </h1>
      <h2>{t("Studies", "Studii")}</h2>
      <div className="start-grid study-links">
        <button className="start-choice practice-choice" onClick={() => go("utcn")}>
          <BookOpenCheck size={26} />
          <b>{t("UTCN exams", "Grile UTCN")}</b>
          <span>
            {t("Choose a subject and practice with diagrams.", "Alege o materie și rezolvă grile cu scheme.")}
          </span>
        </button>
        <button className="start-choice grades-choice" onClick={() => go("utcn", "grades")}>
          <Calculator size={26} />
          <b>{t("Grade calculator", "Calculator de medii")}</b>
          <span>
            {t(
              "Check your grades and annual average with ECTS credits.",
              "Calculează notele și media anuală cu credite.",
            )}
          </span>
        </button>
      </div>
      <h2>{t("Career", "Carieră")}</h2>
      <div className="start-grid career-links">
        {links.map(({ key, icon: Icon, title, text }) => (
          <button key={key} className="start-link" onClick={() => go(key)}>
            <span className="start-symbol">
              <Icon size={21} />
            </span>
            <span>
              <b>{title}</b>
              <span>{text}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
