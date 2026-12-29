import type { Student, T } from "./core"
import { ranked, verified, unique, extract } from "./core"
export const needs: Record<string, string[]> = {
  Pointers: ["C"],
  "C++": ["C"],
  OOP: ["C++"],
  "Data structures": ["C"],
  Algorithms: ["Data structures"],
  "Unit testing": ["Git"],
  Docker: ["Linux"],
  Networking: ["Linux"],
  Multithreading: ["C++", "Linux"],
  PostgreSQL: ["SQL"],
  "REST APIs": ["Networking"],
  React: ["JavaScript"],
  TypeScript: ["JavaScript"],
  "Embedded systems": ["Pointers"],
  "Machine learning": ["Python"],
  "CI/CD": ["Git"],
}
export const bank: Record<string, string[][]> = {
  C: [
    ["int a = 7 / 2; a == ?", "3", "3.5", "4"],
    ["Which opens a binary file for reading?", 'fopen(path, "rb")', 'fopen(path, "wb")', 'fopen(path, "a")'],
    ["Which frees memory returned by malloc?", "free", "delete", "fclose"],
  ],
  Pointers: [
    ["int x=4; int *p=&x; (*p)++; x == ?", "5", "4", "Address of x"],
    ["Type of &x when x is an int?", "int *", "int", "int **"],
    ["Which expression is equivalent to p[2]?", "*(p+2)", "*p+2", "&p+2"],
  ],
  "C++": [
    ["Which container grows dynamically?", "std::vector", "std::array", "int[10]"],
    ["How do you declare a reference to x?", "int &r = x;", "int *r = x;", "int r = x;"],
    ["Which swaps two values?", "std::swap", "std::pair", "std::move alone"],
  ],
  Git: [
    ["Stage one file", "git add file.c", "git status", "git log"],
    ["Inspect unstaged changes", "git diff", "git commit", "git branch"],
    ["Create a local snapshot of staged changes", "git commit", "git fetch", "git pull"],
  ],
  OOP: [
    ["Default access inside a C++ class?", "private", "public", "protected"],
    ["Which enables dynamic dispatch in a base class?", "virtual", "static", "friend"],
    ["Which modifier verifies a method overrides a base method?", "override", "inline", "explicit"],
  ],
  "Data structures": [
    ["FIFO data structure?", "Queue", "Stack", "Heap"],
    ["LIFO data structure?", "Stack", "Queue", "Tree"],
    ["Average lookup in a well-sized hash table?", "O(1)", "O(n²)", "O(log n)"],
  ],
  Algorithms: [
    ["Binary search needs…", "Ordered input", "Distinct values", "A hash function"],
    ["Worst case binary search time?", "O(log n)", "O(n²)", "O(1)"],
    ["Shortest paths in an unweighted graph?", "BFS", "DFS alone", "Heap sort"],
  ],
  Linux: [
    ["Print current directory", "pwd", "ls", "cd"],
    ["List files including hidden ones", "ls -a", "pwd", "mkdir"],
    ["Display the first lines of a file", "head", "tail", "wc"],
  ],
  SQL: [
    ["Filter groups after aggregation", "HAVING", "WHERE", "ORDER BY"],
    ["Keep all rows on the left of a join", "LEFT JOIN", "INNER JOIN", "CROSS JOIN"],
    ["Count rows including null values", "COUNT(*)", "COUNT(column)", "SUM(id)"],
  ],
  Python: [
    ["An immutable sequence?", "tuple", "list", "dict"],
    ["Result of 3 // 2", "1", "1.5", "2"],
    ["len({1,1,2})", "2", "3", "1"],
  ],
  JavaScript: [
    ["Strict equality without coercion", "===", "==", "="],
    ["A function declared async returns a…", "Promise", "Thread", "DOM node"],
    ["Block-scoped variable", "let", "var", "globalThis"],
  ],
  "Unit testing": [
    ["Check expected behavior with…", "an assertion", "a readme", "a log only"],
    ["Boundary test for non-empty array?", "One element", "100 random entries", "Only the average length"],
    ["A test double can isolate…", "an external dependency", "a comment", "a language keyword"],
  ],
  Networking: [
    ["Reliable ordered byte stream?", "TCP", "UDP", "ARP"],
    ["Which resolves a domain to an address?", "DNS", "TCP", "HTML"],
    ["HTTP success status?", "200", "404", "503"],
  ],
  Multithreading: [
    ["Protect a critical section with…", "mutex", "printf", "sleep"],
    ["Wait for a thread to finish", "join", "detach", "yield"],
    ["Which can prevent circular waits?", "Consistent lock order", "More threads", "Busy waiting"],
  ],
  Docker: [
    ["Recipe for an image", "Dockerfile", "Makefile only", "package.json"],
    ["Persist data outside a container", "Volume", "Layer cache only", "stdout"],
    ["List running containers", "docker ps", "docker build", "docker images"],
  ],
  "REST APIs": [
    ["Retrieve a resource", "GET", "DELETE", "PATCH"],
    ["Created response", "201", "404", "500"],
    ["Idempotent replacement", "PUT", "POST", "CONNECT"],
  ],
  "Embedded systems": [
    ["Hardware event handler", "ISR", "SQL", "HTTP"],
    ["Keyword commonly used for memory-mapped I/O", "volatile", "inline", "typedef"],
    ["Convert analog signal to a number", "ADC", "DAC", "UART"],
  ],
  React: [
    ["Store local UI state", "useState", "useMemo", "useId"],
    ["Stable identity in lists", "key", "index only", "className"],
    ["Share data across a subtree", "Context", "Fragment", "Suspense"],
  ],
  TypeScript: [
    ["Union of A and B", "A | B", "A & B", "A + B"],
    ["Optional field", "x?: number", "x!: number", "x: optional"],
    ["Safe top type requiring narrowing", "unknown", "any", "never"],
  ],
  PostgreSQL: [
    ["Execution plan", "EXPLAIN", "GROUP BY", "DROP"],
    ["Undo transaction", "ROLLBACK", "COMMIT", "VACUUM"],
    ["Common default index type", "B-tree", "GIN", "Hash"],
  ],
  "Machine learning": [
    ["Evaluate generalization with…", "held-out data", "training data only", "labels as features"],
    ["Continuous target", "Regression", "Clustering only", "Hashing"],
    ["Reduce overfitting", "Regularization", "Data leakage", "Test-set tuning"],
  ],
  "CI/CD": [
    ["CI stands for", "Continuous integration", "Code inspection", "Cloud interface"],
    ["A repeatable check", "Automated test", "Manual screenshot", "A comment"],
    ["GitHub Actions workflow folder", ".github/workflows", "src/actions", "dist"],
  ],
  Java: [
    ["Superclass keyword", "extends", "uses", "virtual"],
    ["Generic list implementation", "ArrayList", "int[]", "HashMap"],
    ["Compare string contents", "equals", "==", "is"],
  ],
  HTML: [
    ["Main content element", "main", "footer", "meta"],
    ["Alternative text on an image", "alt", "href", "src"],
    ["Ordered list", "ol", "ul", "dl"],
  ],
  CSS: [
    ["Class selector", ".item", "#item", "item"],
    ["Flexible layout", "display: flex", "font: flex", "margin: flex"],
    ["Root-relative unit", "rem", "px", "vh"],
  ],
}
export function gaps(s: Student) {
  const jobs = ranked(s),
    target = jobs.find((j) => j.id === s.target),
    missing = target ? target.missing : jobs.slice(0, 6).flatMap((j) => j.missing)
  return unique([
    ...missing,
    ...extract(s.profile.goal + " " + s.profile.interests),
    "C",
    "Git",
    "C++",
    "Linux",
    "Algorithms",
    "Networking",
    "Multithreading",
    "Unit testing",
  ]).filter((k) => !verified(s).includes(k))
}
export function plans(t: T) {
  return [
    {
      title: "Multithreaded HTTP Server",
      skills: ["C++", "Networking", "Linux", "Multithreading", "Unit testing"],
      hours: 24,
      level: t("Advanced", "Avansat"),
      steps: [
        t("Start a Git repo and define request types", "Creează un repo și tipuri de cereri"),
        t("Accept local TCP connections", "Acceptă conexiuni TCP locale"),
        t("Parse an HTTP GET request", "Interpretează o cerere HTTP GET"),
        t("Implement a fixed-size thread pool", "Implementează un grup de fire de execuție"),
        t("Test concurrent requests and measure latency", "Testează cereri simultane și măsoară latența"),
        t("Document build and usage", "Documentează compilarea și folosirea"),
      ],
    },
    {
      title: "Campus Events API",
      skills: ["Python", "SQL", "PostgreSQL", "REST APIs", "Docker"],
      hours: 18,
      level: t("Intermediate", "Mediu"),
      steps: [
        t("Model events and participants", "Modelează evenimente și participanți"),
        t("Write the SQL schema", "Scrie schema SQL"),
        t("Add event endpoints", "Adaugă rutele pentru evenimente"),
        t("Filter by date", "Filtrează după dată"),
        t("Test duplicate registrations", "Testează înscrierile duplicate"),
        t("Package with Docker and write the README", "Pregătește Docker și README"),
      ],
    },
    {
      title: "Embedded Sensor Logger",
      skills: ["C", "Embedded systems", "Pointers", "Git", "Data structures"],
      hours: 12,
      level: t("Beginner", "Începător"),
      steps: [
        t("Define a C structure for sensor readings", "Definește o structură C pentru măsurători"),
        t("Generate test data", "Generează date de test"),
        t("Build a ring buffer using pointers", "Creează un buffer circular cu pointeri"),
        t("Save binary records", "Salvează înregistrări binare"),
        t("Check data on reload", "Verifică datele la recitire"),
        t("Publish a usage example", "Publică un exemplu de utilizare"),
      ],
    },
    {
      title: "Study Planner",
      skills: ["JavaScript", "TypeScript", "React", "CSS", "Unit testing"],
      hours: 16,
      level: t("Intermediate", "Mediu"),
      steps: [
        t("Define a weekly calendar", "Definește un calendar săptămânal"),
        t("Create typed tasks", "Definește tipurile de sarcini"),
        t("Build React views", "Construiește interfața React"),
        t("Add persistent state", "Adaugă salvarea datelor"),
        t("Test deadlines", "Testează termenele"),
        t("Document the app", "Documentează aplicația"),
      ],
    },
    {
      title: "Algorithm Visualizer",
      skills: ["C++", "OOP", "Algorithms", "Data structures", "Unit testing"],
      hours: 15,
      level: t("Intermediate", "Mediu"),
      steps: [
        t("Design a graph class", "Proiectează clasa graf"),
        t("Implement BFS", "Implementează BFS"),
        t("Implement DFS", "Implementează DFS"),
        t("Output a trace", "Afișează parcursul"),
        t("Test disconnected graphs", "Testează grafuri neconexe"),
        t("Explain time complexity", "Explică complexitatea"),
      ],
    },
  ]
}
export function recommend(s: Student, t: T) {
  const missing = gaps(s)
  const score = (p: ReturnType<typeof plans>[number]) =>
    p.skills.reduce((a, k) => a + (missing.includes(k) ? Math.max(1, 10 - missing.indexOf(k)) : 0), 0)
  return plans(t).sort((a, b) => score(b) - score(a))
}
