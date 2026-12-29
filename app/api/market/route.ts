import { collect, providers } from "../../../src/romania"
import boards from "../../../src/boards.json"
import { posting, details } from "../../../src/market"
import { extract } from "../../../src/core"
const send = (d: unknown, ttl = 900) =>
  Response.json(d, { headers: { "Cache-Control": "public, max-age=" + ttl } })
async function get(path: string) {
  const res = await fetch("https://api.smartrecruiters.com/v1/companies/" + path, {
    signal: AbortSignal.timeout(8500),
    cf: { cacheTtl: 900, cacheEverything: true },
  } as RequestInit)
  if (!res.ok) throw Error()
  return (await res.json()) as any
}
export async function GET(req: Request) {
  const query = new URL(req.url).searchParams,
    country = query.get("country") || "ro"
  if (!Object.hasOwn(boards, country)) return new Response(null, { status: 400 })
  const provider = query.get("provider")
  if (provider !== null) {
    if (country !== "ro" || !providers.includes(provider)) return new Response(null, { status: 400 })
    try {
      const jobs = await collect(provider, async (url, html) => {
        const res = await fetch(url, {
          signal: AbortSignal.timeout(10500),
          cf: { cacheTtl: 1800, cacheEverything: true },
        } as RequestInit)
        if (!res.ok) throw Error()
        return html ? res.text() : res.json()
      })
      return send({ jobs, at: new Date().toISOString(), failed: [] }, 1800)
    } catch {
      return new Response(null, { status: 503 })
    }
  }
  const list = boards[country as keyof typeof boards],
    board = query.get("board") || "",
    id = query.get("id") || ""
  if (board || id) {
    if (!list.includes(board) || !/^\d{6,22}$/.test(id)) return new Response(null, { status: 400 })
    try {
      const item = await get(board + "/postings/" + id)
      if (!posting(item, board, country)) return new Response(null, { status: 404 })
      const desc = details(item)
      return send({
        desc,
        skills: extract(item.name + " " + desc),
        checked: !!desc,
        link:
          typeof item.postingUrl === "string" &&
          item.postingUrl.startsWith("https://jobs.smartrecruiters.com/")
            ? item.postingUrl
            : undefined,
      })
    } catch {
      return new Response(null, { status: 502 })
    }
  }
  const data = await Promise.allSettled(
    list.map(async (b) => {
      const rows = []
      for (let offset = 0; offset < 2500; offset += 100) {
        const d = await get(b + "/postings?country=" + country + "&limit=100&offset=" + offset)
        rows.push(...d.content.map((j: any) => posting(j, b, country)).filter(Boolean))
        if (!d.content.length || offset + d.content.length >= d.totalFound) break
      }
      return rows
    }),
  )
  const jobs = data.flatMap((v) => (v.status === "fulfilled" ? v.value : []))
  const failed = list.filter((_, i) => data[i].status === "rejected")
  if (failed.length === list.length) return new Response(null, { status: 503 })
  return send({ jobs, failed, at: new Date().toISOString() }, failed.length ? 90 : 900)
}
