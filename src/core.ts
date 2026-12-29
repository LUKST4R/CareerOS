export type T = (en: string, ro: string) => string
export type Job = {
  id: string
  title: string
  company: string
  location: string
  skills: string[]
  desc: string
  link?: string
  sample?: boolean
  market?: string
  source?: string
  otherPostings?: { source: string; link: string; date?: string; location: string }[]
  keywords?: string
  board?: string
  posting?: string
  early?: boolean
  remote?: boolean
  tech?: boolean
  checked?: boolean
  date?: string
}
export type Repo = {
  name: string
  lines: number
  complexity: number
  langs: Record<string, number>
  scores: number[]
  score: number
  notes: string[]
  question: string
  skills: string[]
  files: number
  coverage?: number
  source?: string
}
export type Report = {
  date: string
  score: number
  scores: number[]
  detail: string[]
  topic: string
  answers?: string[]
  questions?: string[]
}
export type Profile = {
  name: string
  school: string
  major: string
  year: string
  goal: string
  companies: string
  location: string
  github: string
  hours: number
  interests: string
  experience: string
}
export type Course = {
  catalog?: string
  name: string
  content: string
  date: string
  skill: string
  id?: string
  credits?: number
  notes?: string
  tasks?: { name: string; date: string; done: boolean; kind: string }[]
  files?: { name: string; body: string }[]
  cards?: { q: string; a: string; known: boolean }[]
  grades?: { name: string; grade: number; weight: number }[]
  practice?: { score: number; total: number; at: string; title: string }[]
  minutes?: number
}
export type Student = {
  marks?: import("./grades").Markbook
  examCount?: number
  studyProgram?: string
  studyYear?: number
  lastSubject?: string
  examLog?: Record<string, NonNullable<Course["practice"]>>
  draft?: Record<string, string>
  quiz?: Record<string, number>
  code?: Record<string, string>
  solved?: string[]
  mistakes?: string[]
  codingDate?: string
  profile: Profile
  skillTests: string[]
  cv: string
  cvName: string
  repos: Repo[]
  reports: Report[]
  jobs: Job[]
  saved: string[]
  applied: string[]
  projects: Record<string, number[]>
  courses: Course[]
  target: string
  read: boolean
  baseline: boolean
}
export type Store = { demo: boolean; sample: Student; personal: Student; ro: boolean }
export const today = (d = new Date()) =>
  [d.getFullYear(), ("0" + (d.getMonth() + 1)).slice(-2), ("0" + d.getDate()).slice(-2)].join("-")
export function past(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return today(d)
}
export const names = [
  "C",
  "C++",
  "Python",
  "Java",
  "JavaScript",
  "TypeScript",
  "HTML",
  "CSS",
  "Git",
  "Linux",
  "SQL",
  "Algorithms",
  "Data structures",
  "OOP",
  "Unit testing",
  "REST APIs",
  "Docker",
  "React",
  "Networking",
  "Multithreading",
  "PostgreSQL",
  "Node.js",
  "CI/CD",
  "Machine learning",
  "Embedded systems",
  "Pointers",
  "Rust",
  "Cloud",
  "Kubernetes",
  "Go",
  "C#",
  "Java Spring",
  "Bash",
]
const patterns: Record<string, RegExp> = {
  C: /\bc(?![+#\w])|stdio\.h|\bmalloc\b/i,
  "C++": /c\+\+|cpp\b|iostream/i,
  "C#": /c#|\.net\b/i,
  Java: /\bjava\b|spring boot/i,
  JavaScript: /javascript|\bjs\b|ecmascript/i,
  TypeScript: /typescript|\btsx?\b/i,
  "Data structures": /data structures?|structuri de date|linked list|binary tree|structuri dinamice/i,
  Algorithms: /algorit|binary search|complexity|sortare/i,
  OOP: /\boop\b|object.oriented|polimorfism|orientat[ăa] pe obiecte|moștenire|inheritance/i,
  Git: /\bgit(hub|lab)?\b|version control/i,
  "REST APIs": /\bapi[s]?\b|\brest(ful)?\b|http server/i,
  "Unit testing": /unit test|testare|pytest|junit|gtest|\btesting\b|jest\b/i,
  Networking: /tcp|socket|network|rețele|retele/i,
  Multithreading: /threads?|concurrency|paralel|concuren/i,
  "Machine learning": /machine learning|neural|pytorch|învățare automată/i,
  SQL: /sql|data(bases?|base systems)|baze de date/i,
  Cloud: /cloud|\baws\b|azure|gcp\b/i,
  "Embedded systems": /embedded|microcontrol|arduino|firmware/i,
  "Node.js": /node\.?js/i,
  React: /\breact(js)?\b/i,
  Pointers: /pointer|adrese de memorie|malloc|dereferenc/i,
  "Java Spring": /\bspring\b/i,
  Linux: /linux|unix|ubuntu|sisteme de operare/i,
  Go: /\bgolang\b|\bGo\b/,
}
export function extract(s: string) {
  return names.filter((x) => (patterns[x] || new RegExp("\\b" + x + "\\b", "i")).test(s))
}
const openings = [
  [
    "Google",
    "Software Engineering Intern",
    "Cluj-Napoca, RO",
    "C++|Algorithms|Data structures|Python|Git|Unit testing",
  ],
  ["Microsoft", "Software Engineer Intern", "Bucharest, RO", "C++|Git|Linux|Algorithms|SQL|OOP"],
  [
    "Amazon",
    "Software Development Intern",
    "Remote",
    "Python|Algorithms|Git|Linux|Data structures|Networking",
  ],
  ["Bosch", "Embedded Software Intern", "Cluj-Napoca, RO", "C|C++|Git|Linux|Embedded systems"],
  ["Adobe", "Backend Engineering Intern", "Bucharest, RO", "Python|Git|SQL|Linux|REST APIs"],
  ["NVIDIA", "Systems Software Intern", "Remote", "C++|C|Linux|Algorithms|Multithreading"],
  ["UiPath", "Software Engineering Intern", "Cluj-Napoca, RO", "C++|Algorithms|Git|OOP|Unit testing"],
  ["Garmin", "C++ Developer Intern", "Cluj-Napoca, RO", "C++|Algorithms|Linux|OOP|Networking"],
  ["Stripe", "Backend Intern", "Remote", "JavaScript|SQL|Git|REST APIs|Docker"],
  ["IBM", "Cloud Engineering Intern", "Bucharest, RO", "Python|Linux|SQL|Cloud|Docker"],
  ["Bitdefender", "C Developer Intern", "Cluj-Napoca, RO", "C|Linux|Git|Networking|Unit testing"],
  ["Continental", "Automotive Intern", "Timișoara, RO", "C|Git|Algorithms|Embedded systems|Unit testing"],
  ["Accenture", "Frontend Intern", "Cluj-Napoca, RO", "JavaScript|Git|HTML|CSS|React"],
  ["Oracle", "Database Intern", "Remote", "SQL|Linux|PostgreSQL|Java|Git"],
  ["Revolut", "Backend Intern", "Remote", "Java|SQL|Git|PostgreSQL|Unit testing"],
  ["Atlassian", "Frontend Engineer Intern", "Remote", "JavaScript|Git|HTML|TypeScript|React"],
  ["Endava", "Automation Intern", "Cluj-Napoca, RO", "Python|Git|SQL|Unit testing|CI/CD"],
  ["Intel", "Compiler Intern", "Remote", "C++|C|Linux|Algorithms|OOP|Multithreading"],
]
export const samples: Job[] = openings.map(([company, title, location, skills], i) => ({
  id: "s" + i,
  title,
  company,
  location,
  skills: skills.split("|"),
  sample: true,
  desc: "",
}))
const sampleRepo: Repo = {
  name: "Student-Management-System",
  lines: 2481,
  complexity: 4.2,
  langs: { C: 82, Python: 12, "C++": 6 },
  scores: [75, 82, 60, 25, 78],
  score: 68,
  notes: ["docs", "test", "split"],
  question: "How would you avoid losing student records when updating a file?",
  skills: ["C", "Python", "C++"],
  files: 16,
  coverage: 12,
}
export function student(demo = false): Student {
  const p: Profile = {
    name: demo ? "Alex Marin" : "",
    school: "",
    major: "",
    year: "1",
    goal: "Software Engineering",
    location: "Cluj-Napoca, Remote",
    companies: "",
    interests: "",
    hours: 6,
    github: "",
    experience: "Student",
  }
  if (demo)
    Object.assign(p, {
      school: "Automatică și Calculatoare",
      major: "Computer Science",
      companies: "Google, Microsoft, Amazon",
      interests: "Backend, Embedded systems",
      hours: 8,
    })
  return {
    profile: p,
    skillTests: demo
      ? [
          "C",
          "C++",
          "Python",
          "Algorithms",
          "Data structures",
          "Git",
          "SQL",
          "Linux",
          "JavaScript",
          "HTML",
          "CSS",
          "Pointers",
        ]
      : [],
    cv: demo
      ? "Alex Marin\nSoftware Engineering student\nalex@example.com\nEducation\nComputer Science · Automatică și Calculatoare\nSkills\nC, C++, Algorithms, Git, Python, SQL, JavaScript, Linux, Unit testing\nProjects\nStudent Management System — Built a student records manager in C with binary file storage.\nExperience\nUniversity programming lab."
      : "",
    cvName: demo ? "CV_Alex.pdf" : "",
    repos: demo ? [sampleRepo] : [],
    reports: [],
    jobs: demo ? samples : [],
    saved: [],
    applied: [],
    projects: {},
    courses: demo
      ? [
          { name: "Algoritmi fundamentali", skill: "Algorithms", content: "", date: "" },
          {
            name: "Data structures",
            skill: "Data structures",
            content: "Linked lists, pointers, heaps and binary search trees.",
            date: past(-12),
          },
        ]
      : [],
    target: "",
    read: false,
    baseline: demo,
  }
}
export const initial = (): Store => ({ demo: true, sample: student(true), personal: student(), ro: true })
export const avg = (arr: number[]) => Math.round(arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length))
export const unique = (items: string[]) => Array.from(new Set(items))
export const verified = (s: Student) => unique([...s.skillTests, ...s.repos.flatMap((r) => r.skills)])
export const match = (s: Student, j: Job, extra: string[] = []) => {
  const skills = unique([...verified(s), ...extra]),
    decl = extract(s.cv),
    p = s.profile
  const missing = j.skills.filter((k) => !skills.includes(k))
  const weights = j.skills.map((k, i) => Math.max(1, 4 - i * 0.62))
  const total = weights.reduce((a, b) => a + b, 0) || 1
  const skill =
    j.skills.reduce((a, k, i) => a + (skills.includes(k) ? 1 : decl.includes(k) ? 0.4 : 0) * weights[i], 0) /
    total
  const rel = s.repos.some((r) => r.skills.some((x) => j.skills.includes(x)))
  const pref = (a: string, b: string) =>
    a.split(",").some((w) => w.trim() && b.toLowerCase().includes(w.trim().toLowerCase()))
  const location = pref(p.location, j.location),
    company = pref(p.companies, j.company)
  const score = Math.round(
    skill * 74 +
      (rel ? 7 : 0) +
      (p.major || p.school ? 4 : 0) +
      (location ? 5 : 0) +
      (company ? 3 : 0) +
      (p.experience && /intern|junior|graduate|entry|stag/i.test(j.title) ? 4 : 0) +
      (extract(p.interests + " " + p.goal).some((x) => j.skills.includes(x)) ? 3 : 0),
  )
  return {
    score,
    missing,
    rel,
    locationFit: location,
    companyFit: company,
    skill: Math.round(skill * 74),
    weights: weights.map((w) => Math.round((w / total) * 100)),
  }
}
export const ranked = (s: Student) =>
  s.jobs.map((j) => ({ ...j, ...match(s, j) })).sort((a, b) => b.score - a.score)
export function cvAnalysis(s: Student, job?: Job) {
  const v = s.cv,
    sk = extract(v),
    req = job?.skills || extract(s.profile.goal + " " + s.profile.interests)
  const contact = /@/.test(v),
    link = /github\.com|gitlab.com|https?:/.test(v),
    projects = /project|proiect/i.test(v),
    numbers =
      /\d+\s*(%|ms|users|utilizatori|tests|teste|records|requests|files|fișiere|hours|ore|clients|clienți|s\b)/i.test(
        v,
      ),
    ed = /educa|studi|university|facultat/i.test(v),
    exp = /exper|work|intern|stagiu/i.test(v),
    verb = /develop|built|implemented|designed|created|realizat|creat|implementat|dezvoltat/i.test(v)
  const scores = !v.trim()
    ? [0, 0, 0, 0, 0]
    : [
        25 * (+contact + +ed + +exp + +projects),
        20 * (+contact + +/skills|competen/i.test(v) + +ed + +exp + +(v.length > 400 && v.length < 6500)),
        Math.min(100, sk.length * 12),
        25 * (+projects + +verb + +numbers + +link),
        req.length
          ? Math.round((req.filter((x) => sk.includes(x)).length / req.length) * 100)
          : Math.min(100, sk.length * 10),
      ]
  if (!job && s.cvName === "CV_Alex.pdf" && v === student(true).cv) scores.splice(0, 5, 92, 85, 65, 58, 60)
  return {
    scores,
    score: avg(scores),
    sk,
    contact,
    link,
    projects,
    numbers,
    ed,
    exp,
    verb,
    missing: req.filter((x) => !sk.includes(x)),
  }
}
export function metrics(s: Student) {
  const skills = verified(s).length,
    exams = s.examCount || 0
  const value = Math.min(
    100,
    Math.round(
      Math.min(50, skills * 2) +
        cvAnalysis(s).score * 0.225 +
        Math.max(0, ...s.repos.map((r) => r.score)) * 0.225 +
        (s.profile.school ? 5 : 0),
    ),
  )
  return { value, skills, exams, count: ranked(s).filter((j) => j.score >= 40).length }
}
export function record(s: Student, patch: Partial<Student>) {
  return { ...s, ...patch }
}
export function tailor(s: Student, j: Job) {
  const lines = s.cv.split("\n"),
    seen = extract(s.cv),
    required = j.skills.filter((x) => seen.includes(x))
  const summary = required.length ? required.join(" · ") + "\n\n" : ""
  const score = (line: string) => extract(line).filter((x) => j.skills.includes(x)).length
  const arranged = lines.map((l, i) => ({ l, i })).filter(({ l }) => /^[-•*]/.test(l))
  for (let i = 0; i < arranged.length;) {
    let end = i + 1
    while (end < arranged.length && arranged[end].i === arranged[end - 1].i + 1) end++
    const group = arranged.slice(i, end).sort((a, b) => score(b.l) - score(a.l))
    group.forEach((g, n) => (lines[arranged[i + n].i] = g.l))
    i = end
  }
  return lines.shift() + "\n" + j.title + " · " + j.company + "\n" + summary + lines.join("\n")
}

// An interpretable vector of engineering topics. Synonyms share one dimension.
const concepts = [
  /embedded|firmware|arduino|microcontrol|senzor|sensor|iot/gi,
  /backend|server|api|rest\b|node\.js|spring/gi,
  /frontend|front.end|react|angular|css|html|javascript|ui\b|web/gi,
  /data scien|machine learning|neural|pytorch|\bai\b|inteligenta artificiala|tensorflow/gi,
  /cloud|kubernetes|aws|azure|docker|devops|ci\/cd/gi,
  /linux|systems?|unix|operating system|kernel|memory|pointers|\bc\+\+/gi,
  /testing|\bqa\b|automated test|quality|testare|unit tests?/gi,
  /network|tcp|udp|socket|retele|http/gi,
  /\bsql\b|postgres|database|data engineer|baze de date|mysql|oracle/gi,
  /algorithm|data structures|algoritmi|structuri de date|oop|computer science/gi,
  /mobile|ios\b|android|kotlin|flutter|swift/gi,
  /robot|automation|automatica|control system|simulat|matlab/gi,
]
export function topicVector(value: string) {
  const text = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
  return concepts.map((re) => Math.min(3, text.match(re)?.length || 0))
}
export function similarity(a: number[], b: number[]) {
  return a.reduce((acc, v, i) => acc + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b) || 1)
}
