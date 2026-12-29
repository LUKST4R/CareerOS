import { readFileSync } from "node:fs"
import { secretLike } from "../src/gitpolicy.ts"
import { zipSync } from "fflate"
// Use a fixed source allowlist. Production data, local configuration and generated dependencies never enter this archive.
const paths = [
  ".gitignore",
  "README.md",
  "app/api/identity.ts",
  "app/api/jobs/route.ts",
  "app/api/market/route.ts",
  "app/api/source/route.ts",
  "app/api/state/route.ts",
  "app/chatgpt-auth.ts",
  "app/env.d.ts",
  "app/git.css",
  "app/globals.css",
  "app/layout.tsx",
  "app/page.tsx",
  "app/upgrade.css",
  "components.json",
  "components/ui/accordion.tsx",
  "components/ui/alert-dialog.tsx",
  "components/ui/alert.tsx",
  "components/ui/aspect-ratio.tsx",
  "components/ui/attachment.tsx",
  "components/ui/avatar.tsx",
  "components/ui/badge.tsx",
  "components/ui/breadcrumb.tsx",
  "components/ui/bubble.tsx",
  "components/ui/button-group.tsx",
  "components/ui/button.tsx",
  "components/ui/calendar.tsx",
  "components/ui/card.tsx",
  "components/ui/carousel.tsx",
  "components/ui/chart.tsx",
  "components/ui/checkbox.tsx",
  "components/ui/collapsible.tsx",
  "components/ui/combobox.tsx",
  "components/ui/command.tsx",
  "components/ui/context-menu.tsx",
  "components/ui/dialog.tsx",
  "components/ui/direction.tsx",
  "components/ui/drawer.tsx",
  "components/ui/dropdown-menu.tsx",
  "components/ui/empty.tsx",
  "components/ui/field.tsx",
  "components/ui/form.tsx",
  "components/ui/hover-card.tsx",
  "components/ui/input-group.tsx",
  "components/ui/input-otp.tsx",
  "components/ui/input.tsx",
  "components/ui/item.tsx",
  "components/ui/kbd.tsx",
  "components/ui/label.tsx",
  "components/ui/marker.tsx",
  "components/ui/menubar.tsx",
  "components/ui/message-scroller.tsx",
  "components/ui/message.tsx",
  "components/ui/native-select.tsx",
  "components/ui/navigation-menu.tsx",
  "components/ui/pagination.tsx",
  "components/ui/popover.tsx",
  "components/ui/progress.tsx",
  "components/ui/radio-group.tsx",
  "components/ui/resizable.tsx",
  "components/ui/scroll-area.tsx",
  "components/ui/select.tsx",
  "components/ui/separator.tsx",
  "components/ui/sheet.tsx",
  "components/ui/sidebar.tsx",
  "components/ui/skeleton.tsx",
  "components/ui/slider.tsx",
  "components/ui/sonner.tsx",
  "components/ui/spinner.tsx",
  "components/ui/switch.tsx",
  "components/ui/table.tsx",
  "components/ui/tabs.tsx",
  "components/ui/textarea.tsx",
  "components/ui/toggle-group.tsx",
  "components/ui/toggle.tsx",
  "components/ui/tooltip.tsx",
  "drizzle/0000_workspace.sql",
  "drizzle/0001_club.sql",
  "drizzle/0002_github.sql",
  "hooks/use-mobile.ts",
  "lib/utils.ts",
  "package-lock.json",
  "package.json",
  "postcss.config.mjs",
  "public/favicon.svg",
  "public/fonts/DejaVuSans-Bold.ttf",
  "public/fonts/DejaVuSans.ttf",
  "public/fonts/NOTICE.txt",
  "public/hills.svg",
  "public/icon192.png",
  "public/icon512.png",
  "public/manifest.webmanifest",
  "public/markets/ch.json",
  "public/markets/de.json",
  "public/markets/es.json",
  "public/markets/fr.json",
  "public/markets/gb.json",
  "public/markets/hu.json",
  "public/markets/it.json",
  "public/markets/nl.json",
  "public/markets/pl.json",
  "public/markets/pt.json",
  "public/markets/ro.json",
  "public/markets/ro-extra.json",
  "public/markets/us.json",
  "public/sw.js",
  "scripts/assets.mjs",
  "scripts/build-verified.sh",
  "scripts/execution-profile.mjs",
  "scripts/install-ci.mjs",
  "scripts/install-ci.sh",
  "scripts/install-pnpm.sh",
  "scripts/npm-install.mjs",
  "scripts/pnpm-install.mjs",
  "scripts/run-framework.mjs",
  "scripts/sites-env.mjs",
  "scripts/sites-env.sh",
  "scripts/snapshot.mjs",
  "scripts/tool-environment.mjs",
  "scripts/vite/sites-vite-plugin.LICENSE",
  "scripts/vite/sites-vite-plugin.ts",
  "src/exam.tsx",
  "src/visual.ts",
  "src/catalogue.tsx",
  "src/catalog.json",
  "src/extra.ts",
  "src/acexam.ts",
  "src/drawing.tsx",
  "app/school.css",
  "app/student.css",
  "src/welcome.tsx",
  "src/grades.ts",
  "src/calculator.tsx",
  "tests/grades.test.mjs",
  "tests/school.test.mjs",
  "src/figure.tsx",
  "src/romania.ts",
  "app/exam.css",
  "tests/visual.test.mjs",
  "src/analysis.ts",
  "src/boards.json",
  "src/bundle.ts",
  "src/context.tsx",
  "src/core.ts",
  "src/direct.ts",
  "src/explain.ts",
  "src/gitaccount.tsx",
  "src/gitarchive.ts",
  "src/gitpolicy.ts",
  "src/interview.ts",
  "src/jobs.tsx",
  "src/labs.json",
  "src/learning.ts",
  "src/listings.tsx",
  "src/maker.tsx",
  "src/market.ts",
  "src/polyfill.js",
  "src/portfolio.tsx",
  "src/profile.tsx",
  "src/projects.tsx",
  "src/quizzes.ts",
  "src/resume.ts",
  "src/runner.cjs",
  "src/session.ts",
  "src/study.ts",
  "tests/career.test.mjs",
  "tests/git.test.mjs",
  "tests/platform.test.mjs",
  "tests/solutions.json",
  "tsconfig.json",
  "vendor/shadcn-tailwind-4.13.0.LICENSE.md",
  "vendor/shadcn-tailwind-4.13.0.css",
  "vite.config.ts",
  "worker/index.ts",
]
export function snapshot() {
  const files = Object.create(null)
  for (const path of paths) {
    let data = readFileSync(path)
    // Keep the downloadable cache compatible with the same checks as user uploads.
    if (path.startsWith("public/markets/") && path.endsWith(".json")) {
      const feed = JSON.parse(data)
      feed.jobs = feed.jobs.filter((job) => !secretLike(JSON.stringify(job)))
      data = Buffer.from(JSON.stringify(feed))
    }
    if (path === "app/api/identity.ts") {
      const source = data.toString().split("export async function admin(")[0]
      data = Buffer.from(source + "export async function admin(_req: Request) { return false }\n")
    }
    if (path === "scripts/vite/sites-vite-plugin.ts") {
      data = Buffer.from(
        data
          .toString()
          .replace(
            'await cp(hostingConfig, resolve(outputDirectory, "hosting.json"));',
            "// Portable build has no production site identity.",
          )
          .replace('      const hostingConfig = resolve(root, ".openai", "hosting.json");', ""),
      )
    }
    if (path === "package.json" || path === "package-lock.json") {
      const pkg = JSON.parse(data)
      pkg.name = "careeros"
      if (pkg.packages) pkg.packages[""].name = pkg.name
      if (pkg.scripts) {
        Object.assign(pkg.scripts, {
          predev: "node scripts/assets.mjs",
          pretest: "node scripts/assets.mjs",
          prebuild: "node scripts/assets.mjs",
          test: "node --test tests/*.test.mjs",
          typecheck: "tsc --noEmit",
        })
      }
      data = Buffer.from(JSON.stringify(pkg, null, 2) + "\n")
    }
    if (path === ".gitignore") data = Buffer.from(data.toString() + "\n/public/vendor/\n/.openai/\n")
    files["CareerOS/" + path] = new Uint8Array(data)
  }
  return zipSync(files, { level: 6 })
}
export function snapshotPlugin() {
  const id = "virtual:careeros-source"
  return {
    name: "careeros-owner-export",
    resolveId(source) {
      if (source === id) return "\0" + id
    },
    load(source) {
      if (source === "\0" + id)
        return "export default " + JSON.stringify(Buffer.from(snapshot()).toString("base64"))
    },
  }
}
