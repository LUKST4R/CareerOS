export const maxBytes = 20 * 1024 * 1024,
  maxFile = 8 * 1024 * 1024,
  maxFiles = 500
export const repoName = (v: string) =>
  typeof v === "string" && /^[A-Za-z0-9._-]{1,100}$/.test(v) && v !== "." && v !== ".." && !/\.git$/i.test(v)
export const loginName = (v: string) => typeof v === "string" && /^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/.test(v)
export function pathProblem(path: string) {
  if (
    !path ||
    path.length > 500 ||
    /[\0-\x1f\x7f\\:\u202e]/.test(path) ||
    path.split("/").some((k) => !k || k === "." || k === ".." || k === "__proto__" || /[. ]$/.test(k))
  )
    return "path"
  if (
    /(^|\/)(\.git|\.svn|\.hg|node_modules|\.venv|venv|__pycache__|\.cache|\.next|\.idea|\.vs|\.wrangler|\.DS_Store|Thumbs\.db|__MACOSX)(\/|$)/i.test(
      path,
    )
  )
    return "local"
  if (/^\.github\/workflows\//i.test(path)) return "workflow"
  if (
    /(^|\/)(\.env($|\.)|\.dev\.vars|\.npmrc$|\.pypirc$|\.netrc$|\.ssh\/|\.aws\/|\.git-credentials|id_(rsa|ed25519|ecdsa|dsa)|credentials\.json|service[-_]?account.*\.json|secrets?(\.|$))|\.(pem|keystore|jks|key|p12|pfx|kdbx)$/i.test(
      path,
    ) &&
    !/(^|\/)\.env\.(example|sample|template)$/i.test(path)
  )
    return "private"
  return ""
}
export const secretLike = (s: string) =>
  /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{24,}|sk-(?:proj-)?[a-zA-Z0-9_-]{33,}|AKIA[A-Z0-9]{16}|(?:api[_-]?key|password|secret|access[_-]?token)\s*[:=]\s*["'][^\s"']{10,}["']/i.test(
    s,
  )
export function pathsValid(paths: string[]) {
  if (!paths.length || paths.length > maxFiles) return false
  const seen = new Set<string>()
  for (const path of paths) {
    if (typeof path !== "string" || pathProblem(path)) return false
    const key = path.normalize("NFC").toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
  }
  for (const p of seen) {
    const parts = p.split("/")
    while (parts.length > 1) {
      parts.pop()
      if (seen.has(parts.join("/"))) return false
    }
  }
  return true
}

// Fetch only a small entry point and package metadata when a project is opened.
// Resolve the blobs from the repository's own tree, never from a caller-supplied URL.
type BlobEntry = { type: string; path: string; size: number; sha: string }
export async function examplesFromTree(
  tree: BlobEntry[],
  get: (sha: string) => Promise<{ content?: string }>,
) {
  const files = tree.filter(
    (x) =>
      x.type === "blob" &&
      x.size > 0 &&
      x.size < 100000 &&
      /^[0-9a-f]{40,64}$/.test(x.sha) &&
      !pathProblem(x.path),
  )
  const entries = files.filter(
    (x) =>
      /\.(c|cpp|cc|cxx|js|ts|jsx|tsx|py|rs|go|java|cs|php|swift|kt|html)$/i.test(x.path) &&
      !/(^|\/)(tests?|specs?|__tests__|build|dist|vendor|generated)\/|\.(min|spec|test)\./i.test(x.path),
  )
  const rank = (x: BlobEntry) =>
    (/(^|\/)(main|app|index|server|program|page)\.\w+$/i.test(x.path) ? 0 : 1000) + x.path.length
  const primary = entries.sort((a, b) => rank(a) - rank(b))[0]
  const selected = [primary, files.find((x) => x.path === "package.json")].filter((x): x is BlobEntry => !!x)
  const results = await Promise.all(
    selected.map(async (x) => {
      try {
        const doc = await get(x.sha)
        if (!doc?.content || doc.content.length > 150000) return []
        const body = new TextDecoder("utf-8", { fatal: true }).decode(
          Uint8Array.from(atob(doc.content), (c) => c.charCodeAt(0)),
        )
        if (secretLike(body) || body.includes("\0")) return []
        return [{ path: x.path, body }]
      } catch {
        return []
      }
    }),
  )
  return results.flat()
}
