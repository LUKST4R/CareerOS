export type Question = { q: string; keys: string[]; tip: string }
const q = (q: string, keys: string, tip: string): Question => ({ q, keys: keys.split(","), tip })
export const memory = q(
  "What is the difference between stack and heap memory in C? When would you use dynamic allocation?",
  "stack|stiv,heap|dinamic,malloc|calloc|runtime|variable|rulare,free|release|elibera",
  "Compare automatic lifetime with allocated storage. Use malloc for runtime-sized data, check the result and call free.",
)
export const topics: Record<string, Question[]> = {
  "C / C++": [
    memory,
    q(
      "How would you pass a pointer to a function that changes the caller’s integer?",
      "address|adres|&,pointer|int \\*,derefer|\\*p",
      "Pass &x to an int * parameter and assign through *p.",
    ),
    q(
      "Explain encapsulation and give one C++ example.",
      "private,public,method|member|metod|class",
      "Hide the state in private members. Public methods maintain the class invariants.",
    ),
    q(
      "How do you avoid leaking resources in C++ when an exception is thrown?",
      "raii|smart pointer,destructor|destroy,scope|unique_ptr|stack",
      "Use RAII. A scoped object such as unique_ptr releases its resource in its destructor.",
    ),
  ],
  Backend: [
    q(
      "How would you implement an endpoint to create a student record?",
      "post,valid,201|created,database|sql|insert",
      "Validate a POST body, insert the record in a transaction and return 201 with the new ID.",
    ),
    q(
      "When can a database index slow down an application?",
      "write|insert|update|scrie,space|storage|memorie,read|select|lookup",
      "An index can speed up reads but adds storage and extra work on each write.",
    ),
    q(
      "Explain the difference between PUT and POST.",
      "replace|înlocu,idempot,create|crea",
      "PUT replaces the representation at a known URL and is idempotent. POST can create new resources.",
    ),
  ],
  Algorithms: [
    q(
      "When can you use binary search? Explain its complexity.",
      "sorted|order|sortat,half|middle|jumătate,log",
      "In a sorted array, compare the midpoint and discard half of the interval. This takes O(log n).",
    ),
    q(
      "How would you find a shortest path in an unweighted graph?",
      "bfs|breadth,queue|coad,visited|distance|parent|vizit",
      "Use BFS with a queue. Track visited vertices and parent links to reconstruct the path.",
    ),
    q(
      "Compare an array and a linked list for random access.",
      "index|contiguous|contig,linear|travers|parcurg,o\\(1\\)|constant",
      "Arrays offer constant-time indexing. A linked list requires traversal from an endpoint.",
    ),
  ],
}
export const common = [
  q(
    "How would you test a function that reads student grades?",
    "empty|gol,boundary|limit|minimum|maximum,invalid|error|eroare,expected|assert|aștept",
    "Include empty input, valid boundaries and invalid grades. Assert expected outputs and errors.",
  ),
  q(
    "Describe a difficult bug you solved in a project.",
    "reproduc|problem,debug|trace|log|test,fix|solv|correct|rezolv,result|learn|pass|verifi",
    "State the problem, how you reproduced it, your change and how you checked the result.",
  ),
  q(
    "How do a process and a thread differ?",
    "memory|address|memorie,shared|partaj,stack|stiv",
    "Processes generally have separate address spaces. Threads in a process share memory and have their own stacks.",
  ),
  q(
    "What happens during a Git merge conflict and how would you resolve it?",
    "changes|edit|branch,resolve|manual|choose,add|stage,commit|continue",
    "Review competing edits, choose the intended content, test, stage the files and complete the merge.",
  ),
  q(
    "Explain the purpose of unit tests compared with integration tests.",
    "isolat|izol,component|function|func,interaction|together|integra",
    "Unit tests isolate a function or component. Integration tests check how components interact.",
  ),
  q(
    "How would you measure an optimization in your project?",
    "before|baseline|inițial,after|după,latency|time|memory|timp|memorie",
    "Compare several runs before and after the change on the same input. Track latency and memory use.",
  ),
]
export const projectQuestion = (text: string) =>
  q(
    text,
    "input|argument|param|date,output|return|result|rezultat,edge|limit|empty|invalid|gol,test|assert",
    "State the inputs, the expected output and an edge case. Explain how you would verify the result.",
  )
export const score = (item: Question, answer: string) =>
  Math.round((100 * item.keys.filter((re) => new RegExp(re, "i").test(answer)).length) / item.keys.length)
export const fallbackFollow = (item: Question, answer: string) =>
  score(item, answer) < 60
    ? q(
        "Can you give a concrete example for your last answer? Include the input, expected result and one edge case.",
        "input|example|exempl,expect|output|result|rezultat,edge|limit|zero|empty|gol",
        "Use a specific input, show the expected result and cover a boundary case.",
      )
    : q(
        "How would your approach change if the workload increased 100 times?",
        "memory|space|memorie,time|complex|timp,measure|profil|benchmark|test",
        "Discuss time and memory limits and propose a benchmark before changing the implementation.",
      )
export const challenges = [
  {
    q: "Read one integer n and print the sum of its decimal digits. Ignore the sign. Example: -306 → 9.",
    code: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    // Calculate and print the sum\n\n    return 0;\n}',
    tests: ["-306", "0", "98", "10001", "-1"],
    expected: ["9", "0", "17", "2", "1"],
    tip: "Normalize negative inputs, then accumulate n % 10 while dividing n by 10. Include zero in your tests.",
  },
  {
    q: "Read an integer n from 0 to 10 and print its factorial. Example: 4 → 24.",
    code: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    // Calculate and print n!\n\n    return 0;\n}',
    tests: ["4", "0", "5", "1", "10"],
    expected: ["24", "1", "120", "1", "3628800"],
    tip: "Initialize the product to 1 and multiply by the integers from 2 through n. Check 0! = 1.",
  },
  {
    q: "Read a positive integer n and print 1 if it is prime, otherwise 0. Example: 7 → 1.",
    code: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    // Print 1 or 0\n\n    return 0;\n}',
    tests: ["7", "1", "2", "49", "102"],
    expected: ["1", "0", "1", "0", "0"],
    tip: "Return 0 for n < 2. Try divisors from 2 while i * i <= n. A divisor means the number is composite.",
  },
]
export function execute(code: string, tests: string[]): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker("/vendor/run.js")
    const end = () => {
      clearTimeout(timer)
      worker.terminate()
    }
    const timer = setTimeout(() => {
      end()
      reject(Error("Time limit · 5s"))
    }, 5000)
    worker.onmessage = (e) => {
      end()
      if (e.data.error) reject(Error(e.data.error))
      else resolve(e.data.outputs)
    }
    worker.onerror = (e) => {
      end()
      reject(Error(e.message || "Interpreter unavailable"))
    }
    worker.postMessage({ code, tests })
  })
}
