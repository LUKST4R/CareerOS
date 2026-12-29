export const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } })
export const uid = (req: Request) => req.headers.get("oai-authenticated-user-id")
export const digest = async (value: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))))
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("")
export async function allowed(req: Request) {
  const id = uid(req)
  return (
    !!id &&
    req.headers.get("x-careeros-user") === (await digest(id)) &&
    req.headers.get("sec-fetch-site") !== "cross-site" &&
    req.headers.get("content-type")?.startsWith("application/json")
  )
}
export async function admin(_req: Request) { return false }
