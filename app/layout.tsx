import type { Metadata } from "next"
import "@fontsource-variable/inter"
import "./globals.css"
import "./upgrade.css"
import "./git.css"
import "./exam.css"
import "./school.css"
import "./student.css"
export const metadata: Metadata = {
  title: "CareerOS · Grile UTCN, medii și carieră",
  description: "Exersează pentru examene, calculează media anuală cu credite și pregătește-ți CV-ul.",
  icons: { icon: "/favicon.svg" },
  manifest: "/manifest.webmanifest",
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro">
      <body>{children}</body>
    </html>
  )
}
