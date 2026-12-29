import { useEffect, useState, useRef } from "react"
import { useApp, Git, Dialog } from "./context"
import { currentAccount, disconnect, connect } from "./direct"
import type { T } from "./core"
import { ExternalLink } from "lucide-react"
export function useConnection() {
  const [link, set] = useState<{ login?: string }>(() => ({ login: currentAccount() }))
  function refresh() {
    set({ login: currentAccount() })
  }
  useEffect(() => {
    const timer = setInterval(() => {
      if (link.login !== currentAccount()) refresh()
    }, 5000)
    return () => clearInterval(timer)
  }, [link.login])
  return { link, refresh }
}
export function feedback(t: T, key: string) {
  const messages: Record<string, string[]> = {
    format: [
      "Use a fine-grained GitHub token, never your password.",
      "Folosește un token GitHub de tip Fine-grained, niciodată parola.",
    ],
    source: [
      "Sign in as the site owner to access the CareerOS source.",
      "Intră în contul proprietarului site-ului pentru a încărca sursele CareerOS.",
    ],
    auth: ["Sign in to CareerOS.", "Intră în contul CareerOS."],
    reconnect: [
      "Reconnect GitHub with a valid temporary token.",
      "Reconectează GitHub cu un token temporar valid.",
    ],
    createDenied: [
      "GitHub refused to create the repository (403). Your account was verified. Check the token owner and Repository creation permission, or create an empty repository on GitHub first.",
      "GitHub a refuzat crearea repo-ului (403). Contul este verificat. Verifică proprietarul tokenului și permisiunea Repository creation sau creează mai întâi un repo gol pe GitHub.",
    ],
    contentsDenied: [
      "GitHub denied access to the repository files (403). Select this repository in your token settings and set Contents to Read and write.",
      "GitHub a refuzat accesul la fișiere (403). Selectează acest repo în setările tokenului și alege Read and write la Contents.",
    ],
    accountDenied: [
      "GitHub refused the account request (403). Check your account and token restrictions on GitHub.",
      "GitHub a refuzat accesul la cont (403). Verifică restricțiile contului și ale tokenului pe GitHub.",
    ],
    verifyEmail: [
      "GitHub requires a verified email address (403). Verify it on GitHub before retrying.",
      "GitHub cere o adresă de e-mail confirmată (403). Confirm-o pe GitHub, apoi reîncearcă.",
    ],
    restriction: [
      "GitHub reported an account or policy restriction (403). Review your GitHub notifications before retrying.",
      "GitHub a semnalat o restricție de cont sau o politică de acces (403). Verifică notificările de pe GitHub.",
    ],
    noAccess: [
      "GitHub could not find this repository with your token. Check its name, owner and selected repositories.",
      "GitHub nu a găsit repo-ul cu acest token. Verifică numele, contul și lista de repo-uri selectate.",
    ],
    wrongTarget: [
      "Check the owner, exact name, visibility and write access. CareerOS only accepts your own writable repository with matching visibility.",
      "Verifică proprietarul, numele exact, vizibilitatea și dreptul de scriere. Poți încărca doar într-un repo al tău, cu aceeași vizibilitate.",
    ],
    notEmpty: [
      "This repository already has a branch. No files were sent. Choose an empty repository without a README, license or .gitignore.",
      "Acest repo are deja o ramură. Nu am trimis fișiere. Alege un repo gol, fără README, licență sau .gitignore.",
    ],
    description: [
      "GitHub rejected the description. Use a short, single line.",
      "GitHub a respins descrierea. Folosește o singură linie scurtă.",
    ],
    initializing: [
      "GitHub is preparing the branch. Wait a moment, then retry the upload.",
      "GitHub pregătește ramura. Așteaptă puțin și reîncearcă încărcarea.",
    ],
    rate: [
      "GitHub request limit reached. Retry later.",
      "Ai atins limita de cereri GitHub. Reîncearcă mai târziu.",
    ],
    missing: ["GitHub could not find this account or project.", "GitHub nu a găsit contul sau proiectul."],
    empty: ["No readable project files were found.", "Nu am găsit fișiere de proiect care pot fi citite."],
    conflict: [
      "The remote project changed. Check GitHub before retrying.",
      "Proiectul de pe GitHub s-a schimbat. Verifică-l înainte de a reîncerca.",
    ],
    name: [
      "Name unavailable. Choose a different name. Existing projects are never overwritten.",
      "Numele este indisponibil. Alege altul. Proiectele existente rămân intacte.",
    ],
    size: [
      "Maximum 499 source files, 8 MB each and 20 MB in total including README.",
      "Maximum 499 de fișiere, 8 MB fiecare și 20 MB în total cu README.",
    ],
    duplicate: [
      "Conflicting file names. Rename them and try again.",
      "Există nume de fișiere care se suprapun. Redenumește-le și reîncearcă.",
    ],
    path: ["Unsupported file path in archive.", "Arhiva conține o cale de fișier neacceptată."],
    created: [
      "GitHub created the repository, but its branch could not be verified. Check your account.",
      "Repo-ul a fost creat. Verifică permisiunea Contents și reîncearcă încărcarea.",
    ],
    expired: [
      "Upload session expired. Check your new repository on GitHub.",
      "Sesiunea de încărcare a expirat. Verifică noul repo pe GitHub.",
    ],
    invalid: [
      "Check file names and remove sensitive data.",
      "Verifică numele fișierelor și elimină datele sensibile.",
    ],
    request: [
      "GitHub request failed. Check your connection and try again.",
      "Cererea către GitHub a eșuat. Verifică conexiunea și reîncearcă.",
    ],
    archive: [
      "This ZIP could not be unpacked. Try the project folder instead.",
      "Nu pot extrage această arhivă ZIP. Încearcă să selectezi folderul.",
    ],
  }
  const a = messages[key] || messages.request
  return t(a[0], a[1])
}
export const tokenSettings = "https://github.com/settings/personal-access-tokens"
const tokenPage =
  tokenSettings +
  "/new?name=CareerOS-" +
  new Date().toISOString().slice(0, 16).replace(/[-T:]/g, "") +
  "&expires_in=1&contents=write"
export function ConnectionPanel({
  link,
  refresh,
  disabled = false,
  show,
  toggle,
  scoped = false,
  repo = "",
}: ReturnType<typeof useConnection> & {
  disabled?: boolean
  show: boolean
  toggle: (v: boolean) => void
  scoped?: boolean
  repo?: string
}) {
  const { t } = useApp()
  const field = useRef<HTMLInputElement>(null)
  const [busy, wait] = useState(false),
    [err, error] = useState("")
  async function confirm() {
    if (!field.current || busy) return
    const value = field.current.value
    field.current.value = ""
    wait(true)
    error("")
    try {
      await connect(value)
      refresh()
      toggle(false)
    } catch (e) {
      error(feedback(t, (e as Error).message))
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <section className="card ghconnect">
        <div className="row wrap">
          <span className="tile inkTile">
            <Git size={22} />
          </span>
          <div className="grow">
            <h3>
              {link.login ? "@" + link.login : t("Create a GitHub repository", "Creează un repo pe GitHub")}
            </h3>
            <small>
              {link.login
                ? t(
                    "Account verified for up to 30 minutes. GitHub checks permissions when you publish.",
                    "Cont verificat pentru cel mult 30 de minute. GitHub verifică permisiunile la publicare.",
                  )
                : t(
                    "Choose a project first. You can also download a complete Git repository without signing in.",
                    "Alege proiectul. Poți descărca un repo Git complet și fără conectare.",
                  )}
            </small>
          </div>
          {link.login ? (
            <button
              type="button"
              className="secondary"
              disabled={disabled}
              onClick={() => {
                disconnect()
                refresh()
              }}
            >
              {t("Disconnect", "Deconectează")}
            </button>
          ) : (
            <button className="secondary" disabled={disabled} onClick={() => toggle(true)}>
              {t("Connect GitHub", "Conectează GitHub")}
            </button>
          )}
        </div>
      </section>
      {show && (
        <Dialog
          title={t("Connect GitHub", "Conectează GitHub")}
          close={() => {
            if (!busy) {
              toggle(false)
              error("")
            }
          }}
        >
          <div className="stack git-permissions">
            <p>
              {scoped
                ? t(
                    "Use a fine-grained token limited to this repository.",
                    "Folosește un token de tip Fine-grained limitat la acest repo.",
                  )
                : t(
                    "To create a new repository here, use a temporary fine-grained token for your own GitHub account.",
                    "Pentru a crea un repo aici, folosește un token temporar de tip Fine-grained din contul tău GitHub.",
                  )}
            </p>
            <div className="buttons">
              <a className="secondary" href={tokenSettings} target="_blank" rel="noopener noreferrer">
                {t("Edit token permissions", "Modifică permisiunile")} <ExternalLink size={16} />
              </a>
              <a className="link" href={tokenPage} target="_blank" rel="noopener noreferrer">
                {t("New token", "Token nou")} <ExternalLink size={15} />
              </a>
            </div>
            <ol>
              <li>
                {t(
                  "Under Resource owner, choose your personal account. For a new token, use a one-day expiration.",
                  "La Resource owner alege contul tău personal. Pentru un token nou, alege o durată de o zi.",
                )}
              </li>
              <li>
                {scoped ? (
                  <>
                    {t(
                      "Under Repository access, choose Only select repositories and select ",
                      "La Repository access alege Only select repositories și selectează ",
                    )}
                    <b>{repo}</b>.
                  </>
                ) : (
                  t(
                    "All repositories covers future and existing repositories. To limit write access to just this project, use the Empty repository option instead.",
                    "All repositories include și proiectele existente, și pe cele viitoare. Pentru a limita scrierea la acest proiect, folosește opțiunea Repo gol.",
                  )
                )}
              </li>
              <li>
                {scoped
                  ? t(
                      "In Permissions, set Contents to Read and write. Save your changes.",
                      "La Permissions, alege Read and write pentru Contents. Salvează modificările.",
                    )
                  : t(
                      "In Permissions, add Repository creation with write access and set Contents to Read and write. Check both before saving.",
                      "La Permissions adaugă Repository creation cu drept de scriere și alege Read and write la Contents. Verifică ambele înainte să salvezi.",
                    )}
              </li>
            </ol>
            <label>
              {t("Temporary token", "Token temporar")}
              <input
                type="password"
                ref={field}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="github_pat_…"
                disabled={busy}
              />
            </label>
            <small>
              {t(
                "Sent only to api.github.com. Kept in this tab until you disconnect, reload or reach the time limit. Do not send it in chat.",
                "Se trimite numai către api.github.com. Rămâne în memoria filei până la deconectare, reîncărcare sau expirarea sesiunii. Nu îl trimite în chat.",
              )}
            </small>
            {err && (
              <p role="alert" className="error">
                {err}
              </p>
            )}
            <div className="buttons">
              <button className="primary" onClick={confirm} disabled={busy}>
                {busy ? t("Checking…", "Verific…") : t("Verify account", "Verifică contul")}
              </button>
              <button
                className="link"
                disabled={busy}
                onClick={() => {
                  toggle(false)
                  error("")
                }}
              >
                {t("Back to project", "Înapoi la proiect")}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
