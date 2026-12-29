import { loginName, repoName, examplesFromTree } from "./gitpolicy"

// Short-lived in-memory access, forwarded exclusively to GitHub. No cookies or persistence.
type Account = { login: string; id: number }
type Draft = {
  repo: string
  repoID: number
  branch: string
  parent: string
  private: boolean
  account: number
  expires: number
}
let connection: { user: Account; key: string; until: number } | undefined
const drafts = new Map<string, Draft>()
export function disconnect() {
  connection = undefined
  // Keep only non-secret resume information, bound to the same user and repository.
  for (const [id, draft] of drafts) if (draft.expires <= Date.now()) drafts.delete(id)
}
if (typeof window !== "undefined")
  window.addEventListener("pagehide", () => {
    disconnect()
    drafts.clear()
  })
export function currentAccount() {
  if (connection && Date.now() >= connection.until) disconnect()
  return connection?.user.login
}
async function request(key: string, path: string, data?: unknown, method = data ? "POST" : "GET") {
  if (!path.startsWith("/") || path.startsWith("//")) throw Error("invalid")
  let res: Response
  try {
    res = await fetch("https://api.github.com" + path, {
      method,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + key,
        ...(data ? { "Content-Type": "application/json" } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(60000),
    })
  } catch {
    throw Error("request")
  }
  if (!res.ok) {
    if (res.status === 401) {
      if (connection?.key === key) disconnect()
      throw Error("reconnect")
    }
    // Never echo GitHub response bodies, user content or request headers into the UI.
    const body = (await res.json().catch(() => null)) as {
      message?: unknown
      errors?: { field?: string }[]
    } | null
    const message = typeof body?.message === "string" ? body.message : ""
    if (
      res.status === 429 ||
      (res.status === 403 &&
        (res.headers.get("x-ratelimit-remaining") === "0" ||
          res.headers.has("retry-after") ||
          /rate limit|abuse detection/i.test(message)))
    )
      throw Error("rate")
    if (res.status === 403) {
      if (/verif(?:y|ied|ication).*email|email.*verif/i.test(message)) throw Error("verifyEmail")
      if (/suspend|flagged|restricted|blocked|disabled|policy|SAML/i.test(message)) throw Error("restriction")
      if (path === "/user/repos" && method === "POST") throw Error("createDenied")
      if (path.startsWith("/repos/")) throw Error("contentsDenied")
      throw Error("accountDenied")
    }
    if (res.status === 404) throw Error("missing")
    if (res.status === 422 && path === "/user/repos") {
      if (Array.isArray(body?.errors) && body.errors.some((e) => e?.field === "description"))
        throw Error("description")
      throw Error("name")
    }
    if (res.status === 409 && method === "GET" && path.includes("/git/ref/heads/"))
      throw Error("initializing")
    if ([409, 422].includes(res.status)) throw Error("conflict")
    throw Error("request")
  }
  return (await res.json()) as any
}
export async function connect(key: string) {
  key = key.trim()
  if (!/^github_pat_[a-zA-Z0-9_]{24,255}$/.test(key)) throw Error("format")
  const user = await request(key, "/user")
  if (!loginName(user?.login) || !Number.isSafeInteger(user?.id)) throw Error("reconnect")
  disconnect()
  connection = { key, user: { login: user.login, id: user.id }, until: Date.now() + 30 * 60000 }
  return user.login as string
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
export async function callGit(action: string, params: Record<string, unknown> = {}): Promise<any> {
  const { login, repo, page = 1, id } = params
  if (!currentAccount() || !connection || connection.user.login !== login) throw Error("reconnect")
  const active = connection
  const send = (path: string, data?: unknown, method?: string) => {
    if (!currentAccount() || connection !== active) throw Error("reconnect")
    return request(active.key, path, data, method)
  }
  if (action === "repos") {
    if (typeof page !== "number" || !Number.isInteger(page) || page < 1) throw Error("invalid")
    const items = await send("/user/repos?affiliation=owner&sort=pushed&per_page=100&page=" + page)
    return { items: items.filter((x: any) => x.owner.id === active.user.id), more: items.length === 100 }
  }
  if (typeof repo !== "string" || !repoName(repo)) throw Error("name")
  const base = "/repos/" + login + "/" + repo
  if (action === "detail") {
    const [tree, doc, langs] = await Promise.all([
      send(base + "/git/trees/HEAD?recursive=1").catch(() => null),
      send(base + "/readme").catch(() => null),
      send(base + "/languages").catch(() => ({})),
    ])
    if (!tree && !doc) throw Error("empty")
    const files = tree?.tree?.filter((x: any) => x.type === "blob").map((x: any) => x.path) || []
    return {
      files: files.slice(0, 2500),
      truncated: !!tree?.truncated || files.length > 2500,
      langs,
      readme: doc?.content || "",
      examples: await examplesFromTree(tree?.tree?.slice(0, 2500) || [], (sha) =>
        send(base + "/git/blobs/" + sha),
      ),
    }
  }
  const ref = (branch: string) => branch.split("/").map(encodeURIComponent).join("/")
  if (action === "start") {
    if (typeof params.private !== "boolean" || typeof params.desc !== "string") throw Error("invalid")
    const user = await send("/user")
    if (user.id !== active.user.id || user.login !== login) throw Error("reconnect")
    const existing = params.existing === true
    const created = existing
      ? await send(base).catch((err) => {
          if (err.message === "missing") throw Error("noAccess")
          throw err
        })
      : await send("/user/repos", {
          name: repo,
          private: params.private,
          description: params.desc,
          auto_init: true,
        })
    if (
      created.owner?.id !== user.id ||
      created.name !== repo ||
      created.private !== params.private ||
      !created.default_branch ||
      !created.id
    )
      throw Error(existing ? "wrongTarget" : "created")
    let parent = ""
    if (existing) {
      // Only a user-selected, completely uninitialized personal repo is eligible.
      // GitHub's Git Data API cannot write to an empty repo until its first commit.
      if (
        created.owner.login !== login ||
        created.owner.type !== "User" ||
        created.archived ||
        created.disabled ||
        created.fork ||
        !Number.isSafeInteger(created.id) ||
        !created.permissions?.push ||
        typeof params.readme !== "string" ||
        !params.readme
      )
        throw Error("wrongTarget")
      const branches = await send(base + "/branches?per_page=1")
      if (!Array.isArray(branches) || branches.length) throw Error("notEmpty")
      // PUT without a file SHA cannot replace an existing README.
      const initial = await send(
        base + "/contents/README.md",
        {
          message: "Add project README",
          content: params.readme,
        },
        "PUT",
      )
      if (!initial.commit?.sha || initial.commit.parents?.length !== 0) throw Error("conflict")
      parent = initial.commit.sha
    }
    const key = crypto.randomUUID()
    drafts.set(key, {
      repo,
      repoID: created.id,
      branch: created.default_branch,
      private: created.private,
      parent,
      account: user.id,
      expires: Date.now() + 60 * 60000,
    })
    return { id: key }
  }
  const draft = typeof id === "string" ? drafts.get(id) : undefined
  if (
    !draft ||
    draft.expires <= Date.now() ||
    draft.account !== active.user.id ||
    draft.repo !== repo ||
    draft.private !== params.private
  )
    throw Error("expired")
  const path = base + "/git/",
    branch = ref(draft.branch)
  if (!draft.parent) {
    for (let i = 0; i < 5; i++) {
      try {
        const head = await send(path + "ref/heads/" + branch)
        const first = await send(path + "commits/" + head.object.sha)
        if (!first.sha || first.parents?.length !== 0) throw Error("conflict")
        draft.parent = first.sha
        break
      } catch (e) {
        if (!["missing", "request", "initializing"].includes((e as Error).message)) throw e
        if (i === 4) throw Error("created")
        await wait(600 * (i + 1))
      }
    }
  }
  if (action === "asset") {
    const blob = await send(path + "blobs", { content: params.body, encoding: "base64" })
    if (!blob?.sha) throw Error("request")
    return { sha: blob.sha }
  }
  if (action !== "commit" || !Array.isArray(params.files)) throw Error("invalid")
  const check = await send(base)
  if (
    check.id !== draft.repoID ||
    check.owner?.id !== draft.account ||
    check.private !== draft.private ||
    check.default_branch !== draft.branch
  )
    throw Error("conflict")
  const head = await send(path + "ref/heads/" + branch)
  if (head.object?.sha !== draft.parent) throw Error("conflict")
  const tree = params.files.map((f) => ({
    path: f.path,
    type: "blob",
    mode: f.exec ? "100755" : "100644",
    ...(f.sha ? { sha: f.sha } : { content: f.content }),
  }))
  const root = await send(path + "trees", { tree })
  const commit = await send(path + "commits", {
    tree: root.sha,
    parents: [draft.parent],
    message: "Add project files and README",
  })
  const updated = await send(path + "refs/heads/" + branch, { sha: commit.sha, force: false }, "PATCH")
  if (updated.object?.sha !== commit.sha) throw Error("conflict")
  drafts.delete(id as string)
  return { login, repo, sha: commit.sha, count: tree.length }
}
