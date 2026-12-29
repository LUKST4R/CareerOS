declare namespace Cloudflare {
  interface Env {
    DB: D1Database
  }
}

declare module "virtual:careeros-source" {
  const archive: string
  export default archive
}
