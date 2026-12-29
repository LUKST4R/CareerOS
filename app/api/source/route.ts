import { admin, allowed, reply } from "../identity"
import snapshot from "virtual:careeros-source"

// The browser must prove both the current session and ownership. No public asset URL.
export async function POST(request: Request) {
  if (!(await allowed(request)) || !(await admin(request))) return reply({ error: "source" }, 403)
  return new Response(
    Uint8Array.from(atob(snapshot), (x) => x.charCodeAt(0)),
    {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="CareerOS.zip"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  )
}
