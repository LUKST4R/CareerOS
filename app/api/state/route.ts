import { env } from "cloudflare:workers"
import { admin, allowed, reply, uid, digest } from "../identity"
import { chatGPTSignInPath, chatGPTSignOutPath } from "../../chatgpt-auth"
export async function GET(req: Request) {
  const owner = uid(req)
  if (!owner) return reply({ guest: true, signin: chatGPTSignInPath("/") })
  const tag = await digest(owner)
  if (new URL(req.url).searchParams.has("identity")) return reply({ tag })
  const row = await env.DB.prepare("SELECT version,payload FROM workspaces WHERE owner=?")
    .bind(owner)
    .first<{ version: number; payload: string }>()
  return reply({
    version: row?.version || 0,
    data: row ? JSON.parse(row.payload) : null,
    tag,
    admin: await admin(req),
    signout: chatGPTSignOutPath("/"),
  })
}
export async function PUT(req: Request) {
  const owner = uid(req)
  if (!owner || !(await allowed(req))) return reply({}, 403)
  const { version, data } = (await req.json()) as any
  if (!data?.personal?.profile || !data?.sample?.profile || !Number.isInteger(version)) return reply({}, 400)
  const payload = JSON.stringify(data)
  if (new TextEncoder().encode(payload).length > 1650000) return reply({}, 413)
  const result =
    version === 0
      ? await env.DB.prepare("INSERT OR IGNORE INTO workspaces(owner,version,payload) VALUES(?,1,?)")
          .bind(owner, payload)
          .run()
      : await env.DB.prepare("UPDATE workspaces SET payload=?,version=version+1 WHERE owner=? AND version=?")
          .bind(payload, owner, version)
          .run()
  return result.meta.changes ? reply({ version: version + 1 }) : reply({}, 409)
}
