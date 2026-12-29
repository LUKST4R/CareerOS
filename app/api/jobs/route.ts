export async function GET(req: Request) {
  const company = new URL(req.url).searchParams.get("board") || ""
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(company)) return new Response(null, { status: 400 })
  const res = await fetch("https://boards-api.greenhouse.io/v1/boards/" + company + "/jobs?content=true", {
    signal: AbortSignal.timeout(13000),
  })
  if (!res.ok) return new Response(null, { status: res.status })
  const body: any = await res.json()
  const items = body.jobs
    .filter((j: any) =>
      /intern\b|junior|graduate|entry.level|internship|co.op|apprentice|stagiar/i.test(j.title),
    )
    .slice(0, 40)
    .map((j: any) => ({
      id: company + "-" + j.id,
      title: j.title,
      company: j.company_name || company,
      location: j.location?.name || "—",
      link: j.absolute_url,
      desc: String(j.content || "")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/<[^>]*>/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .slice(0, 4500),
    }))
  return Response.json(items)
}
