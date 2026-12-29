import { zipSync, zlibSync } from "fflate"
import { pathsValid, repoName, secretLike } from "./gitpolicy"
import type { Part } from "./bundle"
const enc = new TextEncoder()
const str = (s: string) => enc.encode(s)
const join = (...arrays: Uint8Array[]) => {
  const out = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0))
  let off = 0
  for (const a of arrays) {
    out.set(a, off)
    off += a.length
  }
  return out
}
const sha = async (bytes: Uint8Array) =>
  new Uint8Array(await crypto.subtle.digest("SHA-1", new Uint8Array(bytes)))
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
function compare(a: Uint8Array, b: Uint8Array) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]
  return a.length - b.length
}
type Node = { files: Map<string, { hash: Uint8Array; mode: string }>; dirs: Map<string, Node> }
const node = (): Node => ({ files: new Map(), dirs: new Map() })
// Create a fresh repository from the reviewed content. Never copy a project's own config, hooks or remotes.
export async function gitZip(name: string, parts: Part[]) {
  if (
    !repoName(name) ||
    !pathsValid(parts.map((p) => p.path)) ||
    parts.some((p) => p.content && secretLike(p.content))
  )
    throw Error("invalid")
  const zip: Record<string, Uint8Array> = Object.create(null)
  const add = (path: string, data: Uint8Array) => {
    zip[name + "/" + path] = data
  }
  const meta = (path: string, data: string) => add(".git/" + path, str(data))
  async function object(kind: string, body: Uint8Array) {
    const payload = join(str(kind + " " + body.length + "\0"), body)
    const hash = await sha(payload),
      id = hex(hash)
    add(".git/objects/" + id.slice(0, 2) + "/" + id.slice(2), zlibSync(payload, { level: 1 }))
    return hash
  }
  const root = node(),
    entries: Uint8Array[] = []
  const files = parts.map((f) => ({ ...f, raw: str(f.path) })).sort((a, b) => compare(a.raw, b.raw))
  for (const f of files) {
    add(f.path, f.bytes)
    const hash = await object("blob", f.bytes)
    const mode = f.exec ? "100755" : "100644"
    const path = f.path.split("/"),
      file = path.pop()!
    let dir = root
    for (const p of path) {
      if (!dir.dirs.has(p)) dir.dirs.set(p, node())
      dir = dir.dirs.get(p)!
    }
    dir.files.set(file, { hash, mode })
    // Git index version 2. Zeroed stat fields force verification on first checkout.
    const entry = new Uint8Array(Math.ceil((63 + f.raw.length) / 8) * 8)
    const view = new DataView(entry.buffer)
    view.setUint32(24, parseInt(mode, 8))
    view.setUint32(36, f.bytes.length)
    entry.set(hash, 40)
    view.setUint16(60, Math.min(f.raw.length, 4095))
    entry.set(f.raw, 62)
    entries.push(entry)
  }
  async function tree(dir: Node): Promise<Uint8Array> {
    const records = Array.from(dir.files, ([key, f]) => ({
      order: str(key),
      data: join(str(f.mode + " " + key + "\0"), f.hash),
    }))
    for (const [key, child] of dir.dirs) {
      records.push({ order: str(key + "/"), data: join(str("40000 " + key + "\0"), await tree(child)) })
    }
    return object("tree", join(...records.sort((a, b) => compare(a.order, b.order)).map((x) => x.data)))
  }
  const treeID = hex(await tree(root))
  const author = "CareerOS <noreply@careeros.invalid> " + Math.floor(Date.now() / 1000) + " +0000"
  const commit = await object(
    "commit",
    str(
      "tree " +
        treeID +
        "\nauthor " +
        author +
        "\ncommitter " +
        author +
        "\n\nInitial import of " +
        name +
        "\n",
    ),
  )
  meta("HEAD", "ref: refs/heads/main\n")
  meta("refs/heads/main", hex(commit) + "\n")
  meta(
    "config",
    "[core]\n\trepositoryformatversion = 0\n\tbare = false\n\tfilemode = false\n\tautocrlf = false\n",
  )
  const header = new Uint8Array(12)
  header.set(str("DIRC"))
  const view = new DataView(header.buffer)
  view.setUint32(4, 2)
  view.setUint32(8, entries.length)
  const index = join(header, ...entries)
  add(".git/index", join(index, await sha(index)))
  return zipSync(zip, { level: 1 })
}
