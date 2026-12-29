export const tracks = [
  "C",
  "Pointers",
  "Algorithms",
  "Data structures",
  "SQL",
  "Python",
  "Digital logic",
  "Linear algebra",
  "Networking",
  "Operating systems",
]
const roNames = [
  "C",
  "Pointeri",
  "Algoritmi",
  "Structuri de date",
  "SQL",
  "Python",
  "Logică digitală",
  "Algebră liniară",
  "Rețele",
  "Sisteme de operare",
]
export const nameOf = (i: number, ro: boolean) => (ro ? roNames : tracks)[i]
export const levelOf = (i: number, ro: boolean) =>
  (ro ? ["Începător", "Intermediar", "Avansat"] : ["Beginner", "Intermediate", "Advanced"])[i]
export const sets = tracks.flatMap((_, k) =>
  Array.from({ length: 30 }, (_, v) => ({ key: k + "-" + v, k, l: Math.floor(v / 10), n: (v % 10) + 1 })),
)
export const titleOf = (id: string, ro: boolean) => {
  const a = sets.find((x) => x.key === id)
  return a ? [nameOf(a.k, ro), levelOf(a.l, ro), "#" + a.n].join(" · ") : ""
}
export type Q = { q: string; why: string; values: number[]; correct: number }
export function generate(id: string, ro = true): Q[] {
  const item = sets.find((x) => x.key === id)
  if (!item) return []
  const { k, l, n } = item
  const t = (r: string, e: string) => (ro ? r : e)
  const a = n + 3,
    b = 2 + (n % 3),
    c = n + 1,
    m = 2 ** a,
    r = a + b,
    p = 2 ** b
  const tri = (a * (a + 1)) / 2,
    z = a * a
  const q = (text: string, correct: number, why: string): [string, number, string] => [text, correct, why]
  const output = t("Ce valoare are", "Evaluate")
  const count = t("Câte iterații?", "Iterations?")
  const questions = () => {
    switch (k) {
      case 0:
        return [
          [
            q(
              output + " " + a + " / " + b + " (int)?",
              Math.floor(a / b),
              t("Împărțirea între întregi trunchiază spre zero.", "Integer division truncates toward zero."),
            ),
            q(
              output + " " + a + " % " + b + "?",
              a % b,
              t("Restul împărțirii întregi.", "Remainder after division."),
            ),
            q(
              output + " " + a + " + " + b + " * " + c + "?",
              a + b * c,
              t("Înmulțirea se face prima.", "Multiply first."),
            ),
            q(
              "int x=" + a + "; int y=x++; y = ?",
              a,
              t("Postincrementarea întoarce vechea valoare.", "Postfix returns the old value."),
            ),
          ],
          [
            q(count + " for(i=0;i<" + a + ";i+=2)", Math.ceil(a / 2), "0, 2, 4, … < " + a),
            q("int x=" + a + "; x *= 1 + " + b + "; x = ?", a * (b + 1), "x = x * (1 + " + b + ")"),
            q(
              "int x=" + a + "; if(0 && ++x) x=1; x = ?",
              a,
              t("Evaluarea se oprește la 0.", "Short-circuit at 0."),
            ),
            q("int x=" + a + "; int y=++x + " + b + "; y = ?", r + 1, "(" + a + " + 1) + " + b),
          ],
          [
            q("unsigned char x=" + (255 + a) + "; x = ? (8 bit)", a - 1, "mod 256"),
            q(
              "int x=" + a + "; x ^= " + b + "; x = ?",
              a ^ b,
              t("XOR păstrează biții diferiți.", "XOR selects different bits."),
            ),
            q(
              "int f(int x){return x<2?1:x+f(x-2);} f(" + a + ") = ?",
              Array.from({ length: Math.floor(a / 2) }, (_, i) => a - i * 2).reduce((x, y) => x + y, 1),
              t("Adună din 2 în 2 până la cazul de bază 1.", "Sum by twos, base case returns 1."),
            ),
            q(
              "int s=0; for(int i=1;i<=" + a + ";i++) s+=i%3; s = ?",
              Math.floor(a / 3) * 3 + [0, 1, 3][a % 3],
              t("Se repetă 1, 2, 0.", "Repeat 1, 2, 0."),
            ),
          ],
        ]
      case 1:
        return [
          [
            q("int v[]={" + [a, b, c] + "}; int *p=v; *p = ?", a, "p = &v[0]"),
            q("int x=" + a + "; int *p=&x; *p+=" + b + "; x = ?", r, t("p indică spre x.", "p refers to x.")),
            q("int v[" + a + "]; sizeof(v) = ? (int = 4 B)", 4 * a, a + " × 4 B"),
            q("int v[]={" + [b, c, a] + "}; *(v+2) = ?", a, "v[2]"),
          ],
          [
            q(
              "int v[" + r + "]; &v[" + a + "] - &v[1] = ?",
              a - 1,
              t("Diferența se măsoară în elemente.", "The difference counts elements."),
            ),
            q("int x=" + a + "; int *p=&x; int **q=&p; **q *= 2; x = ?", 2 * a, "**q = *p = x"),
            q("int v[]={" + [a, c, b] + "}; int *p=v; ++*p; v[0] = ?", a + 1, "++(*p)"),
            q("int v[]={" + [a, c, b] + "}; int *p=v; p++; *p = ?", c, "p = &v[1]"),
          ],
          [
            q(
              "int m[" + a + "][" + b + "]; sizeof(*m) = ? (int = 4 B)",
              b * 4,
              t("Un rând are ", "One row has ") + b + " × 4 B",
            ),
            q(
              "int v[" + a + "]; int *p=v; sizeof(p) + sizeof(v) = ? (64-bit pointer, int = 4 B)",
              8 + a * 4,
              "8 + 4 × " + a,
            ),
            q(
              "int m[" +
                a +
                "][" +
                b +
                "]; " +
                t("Offset în octeți pentru ", "Byte offset of ") +
                "m[" +
                c +
                "][1] (int = 4 B)",
              (c * b + 1) * 4,
              "(row × columns + column) × 4",
            ),
            q(
              "int v[]={" + [a, b, c] + "}; int *p=v+1; int y=*p++ + " + a + "; y = ?",
              r,
              "*(p++) + " + a + " = v[1] + " + a,
            ),
          ],
        ]
      case 2:
        return [
          [
            q(
              t("Câte comparații pentru maximul a ", "Comparisons for a linear maximum of ") +
                a +
                t(" valori, pornind de la prima?", " values, starting at the first?"),
              a - 1,
              "n − 1",
            ),
            q(count + " for(i=1;i<=" + a + ";i++)", a, "1 … " + a),
            q(
              t(
                "Câte permutări circulare prin deplasare distincte are un șir de ",
                "Distinct rotations of a sequence of ",
              ) +
                a +
                t(" valori diferite?", " distinct values?"),
              a,
              t("Câte una pentru fiecare început.", "One per starting point."),
            ),
            q(
              t("Câte accesări pentru o căutare liniară eșuată în ", "Failed linear search probes in ") +
                r +
                " " +
                t("elemente?", "items?"),
              r,
              t("Se verifică toate.", "Check every item."),
            ),
          ],
          [
            q("log₂(" + m + ") = ?", a, "2^" + a + " = " + m),
            q(
              t("Perechi de indici i < j în ", "Index pairs i < j in ") + a + " " + t("elemente?", "items?"),
              z - tri,
              "n(n−1)/2",
            ),
            q(count + " for(i=1;i<" + m + ";i*=2)", a, "log₂(n)"),
            q(
              t("Noduri într-un arbore binar perfect cu ", "Nodes in a perfect binary tree with ") +
                a +
                t(" niveluri?", " levels?"),
              m - 1,
              "2^h − 1",
            ),
          ],
          [
            q("T(1)=1, T(n)=2T(n/2)+n. T(" + m + ") = ?", m * (a + 1), "n(1+log₂ n)"),
            q("T(1)=1, T(n)=T(n-1)+n. T(" + a + ") = ?", tri, "n(n+1)/2"),
            q(
              t("Număr de submulțimi nevide pentru ", "Nonempty subsets of ") +
                a +
                " " +
                t("elemente?", "elements?"),
              m - 1,
              "2^n − 1",
            ),
            q(
              t(
                "Inversiuni într-un șir strict descrescător de ",
                "Inversions in a strictly descending sequence of ",
              ) +
                r +
                " " +
                t("valori?", "values?"),
              (r * (r - 1)) / 2,
              "n(n−1)/2",
            ),
          ],
        ]
      case 3:
        return [
          [
            q("Stack ∅ → push(" + a + "), push(" + b + "), pop(). " + t("Vârful?", "Top?"), a, "LIFO"),
            q("Queue ∅ → enqueue(" + a + "), enqueue(" + r + "). dequeue() = ?", a, "FIFO"),
            q(
              t("Ultimul indice al unui vector cu ", "Last zero-based index of an array with ") +
                a +
                t(" elemente, de la 0?", " items?"),
              a - 1,
              "0 … n−1",
            ),
            q(
              t(
                "Câte legături între noduri într-o listă simplă necirculară de ",
                "Links between nodes in a singly linked, noncircular list of ",
              ) +
                a +
                t(" noduri?", " nodes?"),
              a - 1,
              "n−1",
            ),
          ],
          [
            q(
              t("Muchii într-un arbore cu ", "Edges in a tree of ") + a + t(" noduri?", " nodes?"),
              a - 1,
              "|E|=|V|−1",
            ),
            q(
              t("Părintele indicelui ", "Parent index of ") +
                a +
                t(" în heap binar de la 0?", " in a zero-based binary heap?"),
              Math.floor((a - 1) / 2),
              "⌊(i−1)/2⌋",
            ),
            q(
              t("Fiul drept al indicelui ", "Right child index of ") +
                a +
                t(
                  " în heap binar complet pe niveluri pline, de la 0?",
                  " in a full zero-based heap with children?",
                ),
              2 * a + 2,
              "2i+2",
            ),
            q("hash(k) = k mod 7. hash(" + z + ") = ?", z % 7, z + " % 7"),
          ],
          [
            q(
              t("Muchii în graful complet neorientat K", "Edges of the undirected complete graph K") +
                a +
                "?",
              z - tri,
              "n(n−1)/2",
            ),
            q(
              t("Suma gradelor într-un graf neorientat cu ", "Sum of degrees in an undirected graph with ") +
                r +
                t(" muchii?", " edges?"),
              2 * r,
              "2|E|",
            ),
            q(
              t("Frunze într-un arbore în care fiecare dintre cele ", "Leaves of a tree where each of ") +
                a +
                t(" noduri interne are doi copii?", " internal nodes has two children?"),
              a + 1,
              "L = I + 1",
            ),
            q(
              t("Câte poziții are matricea de adiacență pentru ", "Adjacency matrix entries for ") +
                a +
                t(" noduri?", " vertices?"),
              z,
              "n²",
            ),
          ],
        ]
      case 4: {
        const table = "T(x) = [" + [a, b, a] + ",NULL]. "
        return [
          [
            q(table + "COUNT(*) = ?", 4, t("Toate rândurile.", "All rows.")),
            q(table + "SUM(x) = ?", 2 * a + b, t("SUM ignoră NULL.", "SUM skips NULL.")),
            q(table + "MAX(x) = ?", a, "MAX(" + a + ", " + b + ")"),
            q(table + "COUNT(x) = ?", 3, t("Doar valorile definite.", "Only non-NULL values.")),
          ],
          [
            q(
              table + "COUNT(DISTINCT x) = ?",
              2,
              t("Elimină NULL și duplicatele.", "Skip NULLs and duplicates."),
            ),
            q(
              table + "COUNT(*) WHERE x <> " + b + "?",
              2,
              t("NULL nu trece filtrul.", "NULL fails the filter."),
            ),
            q(table + "COUNT(*) WHERE x IS NULL?", 1, "IS NULL"),
            q(
              t("Câte rânduri? A are ", "Rows? A has ") +
                a +
                t(", B are ", ", B has ") +
                b +
                ". A CROSS JOIN B",
              a * b,
              "|A| × |B|",
            ),
          ],
          [
            q(
              t("JOIN pe aceeași cheie, repetată de ", "JOIN on one key repeated ") +
                a +
                t(" ori în A și de ", " times in A and ") +
                r +
                t(" ori în B. Rânduri?", " times in B. Rows?"),
              a * r,
              "|A| × |B|",
            ),
            q(
              t(
                "LEFT JOIN fără potriviri. Rânduri pentru A cu ",
                "LEFT JOIN without matches. Output rows for A with ",
              ) +
                a +
                t(" rânduri?", " rows?"),
              a,
              t("Se păstrează toate rândurile din stânga.", "Keep every left row."),
            ),
            q(
              table + "SUM(x) OVER () = ?",
              2 * a + b,
              t("Suma întregii ferestre se repetă.", "Window sum repeats on each row."),
            ),
            q(
              table + "SELECT x FROM T GROUP BY x HAVING COUNT(*) > 1",
              a,
              t("Doar valoarea repetată formează grupul cerut.", "Only the repeated value qualifies."),
            ),
          ],
        ]
      }
      case 5:
        return [
          [
            q(a + " // " + b + " = ?", Math.floor(a / b), "floor(a/b)"),
            q("len(list(range(" + a + "))) = ?", a, "0 … n−1"),
            q("[" + [b, c, a] + "][-1] = ?", a, t("Ultimul element.", "Last item.")),
            q('len("ab" * ' + a + ") = ?", a * 2, "2 × " + a),
          ],
          [
            q("sum(range(" + a + ")) = ?", z - tri, "n(n−1)/2"),
            q("len(range(0," + a + ",2)) = ?", Math.ceil(a / 2), "0,2,4, … < " + a),
            q(
              "len({" + [a, a, b, c + 5] + "}) = ?",
              3,
              t("Un set reține valori distincte.", "Sets keep unique values."),
            ),
            q(
              "-" + a + " // " + b + " = ?",
              Math.floor(-a / b),
              t("Rotunjire spre minus infinit.", "Round toward negative infinity."),
            ),
          ],
          [
            q("sum(i*i for i in range(" + a + ")) = ?", ((a - 1) * a * (2 * a - 1)) / 6, "(n−1)n(2n−1)/6"),
            q(
              "m=[[0]]*" + a + "; m[0][0]=2; sum(x[0] for x in m) = ?",
              2 * a,
              t("Listele interne sunt același obiect.", "Inner rows share a reference."),
            ),
            q(
              "f=[lambda: i for i in range(" + a + ")]; f[0]() = ?",
              a - 1,
              t("i este citit la apel.", "i is bound at call time."),
            ),
            q(
              "sum(range(" + a + ",0,-2)) = ?",
              Math.ceil(a / 2) * Math.ceil((a + 1) / 2),
              t("Adună din doi în doi până la 1 sau 2.", "Add every other value down to 1 or 2."),
            ),
          ],
        ]
      case 6:
        return [
          [
            q("(" + a.toString(2) + ")₂ → decimal", a, t("Adună puterile lui 2.", "Add powers of two.")),
            q("(" + z.toString(16).toUpperCase() + ")₁₆ → decimal", z, t("Baza 16.", "Base 16.")),
            q(t("Maxim fără semn pe ", "Unsigned maximum for ") + a + " bits?", m - 1, "2ⁿ−1"),
            q(t("Combinații pe ", "Combinations for ") + a + " bits?", m, "2ⁿ"),
          ],
          [
            q(a + " & " + b + " = ?", a & b, "AND · " + a.toString(2) + " & " + b.toString(2)),
            q(a + " | " + b + " = ?", a | b, "OR · " + a.toString(2) + " | " + b.toString(2)),
            q(a + " << " + b + " = ?", a * p, "× 2^" + b),
            q(a + " >> 1 = ?", Math.floor(a / 2), "⌊n/2⌋"),
          ],
          [
            q(
              t("Minim în complement față de 2 pe ", "Two’s complement minimum for ") + a + " bits?",
              -m / 2,
              "−2^(n−1)",
            ),
            q(
              t(
                "Valoarea fără semn a codului pe 8 biți în complement față de 2 pentru ",
                "Unsigned value of 8-bit two’s complement encoding of ",
              ) +
                -a +
                "?",
              256 - a,
              "256 − " + a,
            ),
            q("Gray(" + a + ") → decimal", a ^ (a >> 1), "n XOR (n >> 1)"),
            q(t("Câți biți de 1 are ", "Set bits of ") + (m - 2) + "?", a - 1, (m - 2).toString(2)),
          ],
        ]
      case 7:
        return [
          [
            q(
              "(" + a + ",1) · (2," + b + ") = ?",
              2 * a + b,
              t("Suma produselor pe componente.", "Sum component products."),
            ),
            q("‖(" + a + "," + b + ")‖² = ?", z + b * b, "x² + y²"),
            q(
              "tr([[" + a + ",2],[1," + b + "]]) = ?",
              r,
              t("Suma diagonalei principale.", "Sum the main diagonal."),
            ),
            q(t("Componente într-o matrice ", "Entries in a matrix ") + a + " × " + b + "?", a * b, "m × n"),
          ],
          [
            q("det([[" + a + ",2],[1," + b + "]]) = ?", a * b - 2, "ad−bc"),
            q("2x+y=" + (2 * a + b) + ", y=" + b + ". x = ?", a, "x = (2x+y−y)/2"),
            q("det(" + a + " I₂) = ?", z, "a²"),
            q("A=[[" + a + ",1],[2,3]]. (A²)₁₁ = ?", z + 2, "row₁ · col₁"),
          ],
          [
            q("A ∈ ℝ^(" + b + "×" + a + "), rank(A)=2. dim ker A = ?", a - 2, "nullity = columns − rank"),
            q("det(A)=" + a + ", A ∈ ℝ^(3×3). det(2A) = ?", 8 * a, "2³ det(A)"),
            q("det(A)=" + a + ", det(B)=" + b + ". det(AᵀB) = ?", a * b, "det(Aᵀ)=det(A)"),
            q(
              "A²=A, rank(A)=" + a + ". tr(A) = ?",
              a,
              t(
                "Valorile proprii sunt 0 și 1. Multiplicitatea lui 1 este rangul.",
                "Eigenvalues are 0 and 1. Rank counts the ones.",
              ),
            ),
          ],
        ]
      case 8:
        return [
          [
            q(a + " B = ? bits", 8 * a, "1 B = 8 bits"),
            q(a + " KiB = ? B", 1024 * a, "2¹⁰ B/KiB"),
            q(a + " MB/s = ? Mb/s", 8 * a, "1 B = 8 bits"),
            q(t("Durata în secunde pentru ", "Seconds for ") + a + " MB @ 4 Mb/s?", 2 * a, "8 × MB / Mbps"),
          ],
          [
            q(t("Adrese totale IPv4 /", "Total IPv4 addresses /") + (32 - a) + "?", m, "2^(32−prefix)"),
            q(
              t(
                "Gazde utilizabile în subrețeaua IPv4 clasică /",
                "Usable hosts in a traditional IPv4 subnet /",
              ) +
                (32 - a) +
                "?",
              m - 2,
              t("Scazi rețeaua și broadcastul.", "Subtract network and broadcast."),
            ),
            q(
              t("RTT în ms, traseu simetric, un sens ", "RTT in ms, symmetric path, one way ") + a + " ms?",
              2 * a,
              "2 × delay",
            ),
            q(
              t("Timp de transmisie în ms pentru ", "Transmission time in ms for ") +
                a * 1000 +
                " B @ 8 Mb/s?",
              a,
              "bits / rate",
            ),
          ],
          [
            q(
              t("Câte subrețele /", "How many /") + (16 + a) + t(" într-un /16?", " subnets fit in /16?"),
              m,
              "2^(prefix−16)",
            ),
            q(
              t("Produs bandă × întârziere în kB la ", "Bandwidth-delay product in kB at ") +
                a +
                " Mb/s, RTT 8 ms?",
              a,
              "Mbps × ms / 8",
            ),
            q(
              t("Număr minim de segmente TCP pentru ", "Minimum TCP segments for ") +
                (a * 1460 + 1) +
                " B, MSS 1460?",
              a + 1,
              "⌈bytes/MSS⌉",
            ),
            q(
              "TCP · SEQ=" +
                z +
                ", " +
                a +
                " B " +
                t("fără SYN/FIN. Următorul SEQ?", "without SYN/FIN. Next SEQ?"),
              z + a,
              "SEQ + bytes",
            ),
          ],
        ]
      default:
        return [
          [
            q(
              t("Memorie în KiB pentru ", "KiB for ") + a + t(" pagini de 4 KiB?", " pages of 4 KiB?"),
              4 * a,
              "pages × size",
            ),
            q(
              t("Câte fire în ", "Threads in ") +
                a +
                t(" procese a câte 3 fire?", " processes of 3 threads each?"),
              a * 3,
              "3 × " + a,
            ),
            q(
              t("Un proces pornește la t=", "A process starts at t=") +
                a +
                t(" și rulează continuu ", " and runs continuously for ") +
                b +
                " ms. t final (ms)?",
              r,
              "start + CPU",
            ),
            q(
              t("Câte procese după ", "Processes after ") +
                a +
                t(
                  " apeluri fork consecutive executate de toate procesele, de la unul, fără erori?",
                  " successful fork calls in every process starting with one?",
                ),
              m,
              "2ⁿ",
            ),
          ],
          [
            q(
              t("Număr de pagină de la 0, adresă ", "Zero-based page index, address ") +
                (a * 4096 + b) +
                " B, page 4 KiB?",
              a,
              "⌊address / 4096⌋",
            ),
            q(
              t("Offset în pagină, adresă ", "Page offset, address ") + (b * 4096 + a) + " B, page 4 KiB?",
              a,
              "address mod 4096",
            ),
            q(
              "Round robin · CPU " + a + " ms, quantum 3 ms. " + t("Câte tranșe?", "Slices?"),
              Math.ceil(a / 3),
              "⌈CPU/quantum⌉",
            ),
            q(
              "FCFS · " +
                a +
                t(
                  " procese gata la t=0, fiecare 2 ms. Așteptare ultimul (ms)?",
                  " tasks ready at t=0, each 2 ms. Last wait (ms)?",
                ),
              (a - 1) * 2,
              "(n−1) × 2",
            ),
          ],
          [
            q(
              t("Biți de offset pentru pagini de ", "Offset bits for pages of ") + m + " B?",
              a,
              "log₂(size)",
            ),
            q(
              "Amdahl · " +
                a +
                t(" secunde seriale, ", " serial seconds, ") +
                2 * a +
                t(
                  " secunde perfect paralelizabile pe 2 nuclee. Total (s)?",
                  " perfectly parallel seconds on 2 cores. Total (s)?",
                ),
              2 * a,
              "serial + parallel / 2",
            ),
            q(
              "FIFO · 3 frames ∅, " +
                [a, b, r, a, c, b] +
                ". " +
                t("Câte defecte de pagină?", "Page faults?"),
              4,
              t("Primele trei și a cincea referință.", "First three references and the fifth."),
            ),
            q(
              t("Fragmentare internă în octeți pentru ", "Internal fragmentation in bytes for ") +
                (4096 + a) +
                " B, page 4 KiB?",
              4096 - a,
              "2 × 4096 − size",
            ),
          ],
        ]
    }
  }
  return questions()[l].map(([q, correct, why], i) => {
    const pos = (n * 31 + k * 7 + l + i * 3 + n * i * i) % 4
    const d = ((i + n + k) % 3) + 1
    const values = [correct + d, correct - d, correct + (n % 2 ? 1 : -1) * (d + 1)]
    values.splice(pos, 0, correct)
    return { q, correct, why, values }
  })
}
export function mark(id: string, answers: number[]) {
  const qs = generate(id)
  if (
    !qs.length ||
    !Array.isArray(answers) ||
    answers.length !== qs.length ||
    !answers.every((a, i) => qs[i].values.includes(a))
  )
    return -1
  return qs.filter((q, i) => q.correct === answers[i]).length * 25
}
