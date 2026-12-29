import ignore from "ignore"
import { unzipSync, zipSync } from "fflate"
import { pathProblem, pathsValid, secretLike, maxBytes, maxFile, maxFiles, repoName } from "./gitpolicy"
import { callGit } from "./direct"
export type Part = { path: string; bytes: Uint8Array; content?: string; exec: boolean }
type Skip = { path: string; reason: string }
const enc = new TextEncoder()
const decode = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })
export const mdPart = (md: string): Part => ({
  path: "README.md",
  bytes: enc.encode(md),
  content: md,
  exec: false,
})
const base64 = (bytes: Uint8Array) => {
  let str = ""
  for (let i = 0; i < bytes.length; i += 16000) str += String.fromCharCode(...bytes.slice(i, i + 16000))
  return btoa(str)
}
export async function pack(files: File[]) {
  const parts: Part[] = [],
    skipped: Skip[] = []
  let name = "",
    total = 0
  let entries: { path: string; size: number; get: () => Promise<Uint8Array> }[] = []
  if (!files.length) throw Error("empty")
  if (files.length === 1 && /\.zip$/i.test(files[0].name)) {
    const f = files[0]
    if (f.size > maxBytes) throw Error("size")
    name = f.name.slice(0, -4)
    const seen = new Set<string>()
    let allocated = 0
    const unpacked = unzipSync(new Uint8Array(await f.arrayBuffer()), {
      filter(item) {
        const p = item.name
        if (p.endsWith("/")) return false
        if (pathProblem(p) === "path") throw Error("path")
        if (seen.has(p)) throw Error("duplicate")
        seen.add(p)
        if (seen.size > 20000) throw Error("size")
        if (pathProblem(p) === "local") {
          skipped.push({ path: p, reason: "local" })
          return false
        }
        if (item.originalSize > maxFile || (allocated += item.originalSize) > maxBytes) throw Error("size")
        return true
      },
    })
    entries = Object.entries(unpacked).map(([path, data]) => ({
      path,
      size: data.length,
      get: async () => data,
    }))
  } else {
    entries = files.map((f) => ({
      path: f.webkitRelativePath || f.name,
      size: f.size,
      get: async () => new Uint8Array(await f.arrayBuffer()),
    }))
    name = files[0].name.replace(/\.[^.]+$/, "")
  }
  const top = entries[0]?.path.split("/")[0]
  const strip =
    top &&
    entries.every((x) => x.path.startsWith(top + "/")) &&
    top[0] !== "." &&
    !pathProblem(top) &&
    (!name ||
      files[0].webkitRelativePath ||
      !["src", "app", "lib", "public", "docs", "tests"].includes(top.toLowerCase()))
  if (strip) name = top
  const relative = (path: string) => (strip ? path.slice(top.length + 1) : path)
  const rules = new Map<string, ReturnType<typeof ignore>>()
  for (const entry of entries) {
    const path = relative(entry.path)
    if (!/(^|\/)\.gitignore$/.test(path) || pathProblem(path)) continue
    if (entry.size > 256000) throw Error("size")
    const directory = path.slice(0, -".gitignore".length)
    rules.set(directory, ignore().add(new TextDecoder().decode(await entry.get())))
  }
  function ignored(path: string) {
    let dir = "",
      skip = false
    for (const part of path.split("/")) {
      const match = rules.get(dir)?.test(path.slice(dir.length))
      if (match?.ignored) skip = true
      if (match?.unignored) skip = false
      dir += part + "/"
    }
    return skip
  }
  let old = ""
  for (const entry of entries) {
    let path = relative(entry.path)
    if (pathProblem(entry.path) === "path") throw Error("path")
    const reason = pathProblem(path) || (ignored(path) ? "ignored" : "")
    if (reason) {
      skipped.push({ path, reason })
      continue
    }
    if (entry.size > maxFile || (total += entry.size) > maxBytes || parts.length >= maxFiles - 1)
      throw Error("size")
    const bytes = await entry.get()
    let content: string | undefined
    if (!bytes.includes(0)) {
      try {
        content = decode.decode(bytes)
      } catch {}
    }
    if (secretLike(content ?? new TextDecoder().decode(bytes))) {
      skipped.push({ path, reason: "private" })
      continue
    }
    if (/^readme\.md$/i.test(path)) {
      if (old) throw Error("duplicate")
      old = "README.original.md"
      let i = 1
      while (
        entries.some(
          (f) => f.path.toLowerCase() === (strip ? top.toLowerCase() + "/" : "") + old.toLowerCase(),
        )
      )
        old = "README.original-" + i++ + ".md"
      path = old
    }
    parts.push({ path, bytes, content, exec: !!content?.startsWith("#!") || /^(gradlew|mvnw)$/.test(path) })
  }
  if (!parts.length) throw Error("empty")
  if (!pathsValid(parts.map((f) => f.path).concat("README.md"))) throw Error("duplicate")
  const safe = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w.-]+/g, "-")
    .slice(0, 100)
  return { parts, skipped, old, total, name: repoName(safe) ? safe : "project" }
}
export type Bundle = Awaited<ReturnType<typeof pack>>
export function zipFiles(parts: Part[]) {
  const bag: Record<string, Uint8Array> = Object.create(null)
  for (const f of parts) bag[f.path] = f.bytes
  return zipSync(bag, { level: 1 })
}
export type Stage = { id?: string; hashes: Map<string, string> }
export async function publish(
  parts: Part[],
  target: { login: string; repo: string; desc: string; private: boolean; existing?: boolean },
  stage: Stage,
  progress: (x: number) => void,
  send = callGit,
) {
  if (
    !pathsValid(parts.map((f) => f.path)) ||
    !repoName(target.repo) ||
    secretLike(target.desc) ||
    parts.some((p) => p.content !== undefined && secretLike(p.content))
  )
    throw Error("invalid")
  if (parts.reduce((v, p) => v + p.bytes.length, 0) > maxBytes) throw Error("size")
  progress(5)
  if (!stage.id) {
    const readme = parts.find((p) => p.path === "README.md")
    if (target.existing && !readme?.bytes.length) throw Error("invalid")
    stage.id = (
      await send("start", target.existing ? { ...target, readme: base64(readme!.bytes) } : target)
    ).id
  }
  progress(14)
  const files = []
  let remaining = 4 * 1024 * 1024
  for (const [i, p] of parts.entries()) {
    const file = { path: p.path, exec: p.exec }
    if (typeof p.content === "string" && (p.path === "README.md" || p.bytes.length < remaining)) {
      files.push({ ...file, content: p.content })
      remaining -= p.bytes.length
    } else {
      if (!stage.hashes.has(p.path)) {
        const blob = await send("asset", { ...target, id: stage.id, body: base64(p.bytes) })
        stage.hashes.set(p.path, blob.sha)
      }
      files.push({ ...file, sha: stage.hashes.get(p.path) })
    }
    progress(14 + Math.round(((i + 1) * 65) / parts.length))
  }
  const result = await send("commit", { ...target, id: stage.id, files })
  if (
    !result.sha ||
    result.count !== files.length ||
    result.login !== target.login ||
    result.repo !== target.repo
  )
    throw Error("conflict")
  progress(100)
  return result
}
