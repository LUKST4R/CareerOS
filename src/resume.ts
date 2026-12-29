export type Section = { name: string; text: string }
export type Resume = {
  name: string
  title: string
  contact: string
  sections: Section[]
  color: string
  center: boolean
}
export async function makePDF(
  data: Resume,
  loader = async (name: string) => {
    const response = await fetch("/fonts/" + name)
    if (!response.ok) throw Error("font")
    return new Uint8Array(await response.arrayBuffer())
  },
) {
  const { jsPDF } = await import("jspdf")
  const doc = new jsPDF({ unit: "mm", format: "a4", putOnlyUsedFonts: true, compress: true })
  for (const style of ["normal", "bold"]) {
    const name = "DejaVuSans" + (style === "normal" ? "" : "-Bold") + ".ttf"
    const bytes = await loader(name)
    let binary = ""
    for (let i = 0; i < bytes.length; i += 16000) binary += String.fromCharCode(...bytes.slice(i, i + 16000))
    doc.addFileToVFS(name, btoa(binary))
    doc.addFont(name, "DejaVu", style)
  }
  doc.setProperties({ title: "CV " + data.name })
  let y = 0
  function page() {
    if (y) doc.addPage()
    doc.setFillColor(data.color)
    doc.rect(0, 0, 210, 3, "F")
    y = 21
  }
  page()
  function write(text: string, size = 10, bold = false, header = false, color = "#243448") {
    if (!text.trim()) return
    doc.setFont("DejaVu", bold ? "bold" : "normal")
    doc.setFontSize(size)
    doc.setTextColor(color)
    const lines = doc.splitTextToSize(text.trim().replace(/\t/g, "    "), 174) as string[]
    const mid = header && data.center
    for (const line of lines) {
      if (y > 278) page()
      doc.text(line, mid ? 105 : 18, y, { align: mid ? "center" : "left" })
      y += size * 0.52
    }
  }
  write(data.name, 22, true, true, data.color)
  write(data.title, 13, false, true)
  write(data.contact, 9, false, true)
  for (const x of data.sections) {
    y += 4
    if (y > 264) page()
    write(x.name.toUpperCase(), 11, true, false, data.color)
    doc.setDrawColor(data.color)
    doc.setLineWidth(0.2)
    doc.line(18, y - 3.5, 192, y - 3.5)
    y += 2
    write(x.text)
  }
  return doc
}
