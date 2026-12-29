const name = "careeros-static-v1"
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url)
  if (
    url.origin !== location.origin ||
    e.request.method !== "GET" ||
    !/^\/(vendor\/|assets\/|hills\.svg|favicon\.svg)/.test(url.pathname)
  )
    return
  e.respondWith(
    caches.open(name).then(async (cache) => {
      try {
        const res = await fetch(e.request)
        if (res.ok && res.type === "basic" && !res.redirected) await cache.put(e.request, res.clone())
        return res
      } catch {
        return (await cache.match(e.request)) || Response.error()
      }
    }),
  )
})
