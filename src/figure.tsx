import { DrawingView } from "./drawing"
import { useId } from "react"
import type { Diagram } from "./visual"
const pos = [
  [38, 127],
  [148, 37],
  [148, 127],
  [148, 217],
  [319, 111],
  [319, 215],
  [462, 127],
]
export function Figure({ pic, ro }: { pic: Diagram; ro: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "")
  if (pic.kind === "drawing") return <DrawingView pic={pic} />
  if (pic.kind === "table")
    return (
      <div className="fig-scroll">
        <table className="fig-table">
          <thead>
            <tr>
              {pic.rows[0].map((s, i) => (
                <th key={i}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pic.rows.slice(1).map((r, i) => (
              <tr key={i}>
                {r.map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  if (pic.kind === "array")
    return (
      <div className="fig-scroll">
        <div className="fig-array">
          {pic.values.map((x, i) => (
            <span className={pic.marker === i ? "active" : ""} key={i}>
              <small>{pic.marker === i ? "p" : i}</small>
              <b>{x}</b>
            </span>
          ))}
        </div>
      </div>
    )
  if (pic.kind === "code") return <pre className="fig-code">{pic.lines.join("\n")}</pre>
  if (pic.kind === "map")
    return (
      <div className="fig-map">
        <b>{pic.center}</b>
        {pic.labels.map((x, i) => (
          <div key={i}>
            {pic.labels.length > 1 && <b>{"AB"[i] + ". "}</b>}
            {x}
          </div>
        ))}
      </div>
    )
  if (pic.kind === "graph")
    return (
      <svg
        className="fig-graph"
        viewBox="0 0 500 254"
        role="img"
        aria-label={
          (ro ? "Graf neorientat. " : "Undirected graph. ") +
          pic.edges.map(([a, b, w]) => pic.names[a] + "–" + pic.names[b] + " = " + w).join(", ")
        }
      >
        {pic.edges.map(([a, b], i) => (
          <line key={i} x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} />
        ))}
        {pic.edges.map(([a, b, w], i) => {
          const ratio = [0.48, 0.5, 0.5, 0.5, 0.52, 0.5, 0.52, 0.3, 0.32, 0.5, 0.5, 0.5][i]
          return (
            <g
              key={i}
              transform={
                "translate(" + [0, 1].map((k) => pos[a][k] + (pos[b][k] - pos[a][k]) * ratio).join(" ") + ")"
              }
            >
              <circle r={13} fill="white" />
              <text className="edge-label">{w}</text>
            </g>
          )
        })}
        {pos.map(([x, y], i) => (
          <g key={i} transform={"translate(" + x + " " + y + ")"}>
            <circle className="fig-node" r={19} />
            <text>{pic.names[i]}</text>
          </g>
        ))}
      </svg>
    )
  if (pic.kind === "forest") {
    const { parents: P, names, ranks, labels } = pic,
      binary = !!labels
    const xy: number[][] = []
    let next = 0
    function place(i: number, depth: number): number {
      const kids = P.flatMap((p, j) => (p === i && j !== i ? [j] : []))
      const xs = kids.map((j) => place(j, depth + 1))
      const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : next++ * 65 + 36
      xy[i] = [x, depth * 64 + 40]
      return x
    }
    for (const [i, p] of P.entries())
      if (i === p) {
        place(i, 0)
        next += 0.26
      }
    const width = next * 65 - 10,
      height = Math.max(...xy.map((x) => x[1])) + 26
    const alt = P.map(
      (p, i) =>
        (labels?.[i] || names[i]) +
        (i === p
          ? (ro ? " rădăcină" : " root") + (ranks[i] ? " (" + ranks[i] + ")" : "")
          : " → " + (labels?.[p] || names[p])),
    ).join(", ")
    return (
      <svg
        viewBox={"0 0 " + width + " " + height}
        role="img"
        aria-label={alt}
        className="fig-forest"
        style={{ maxWidth: width * 1.35 }}
      >
        <defs>
          <marker id={id} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
            <path d="M0 0L8 4L0 8Z" fill="#42667a" />
          </marker>
        </defs>
        {xy.map(([x, y], i) => {
          const [a, b] = xy[P[i]],
            q = Math.hypot(a - x, b - y)
          return !q ? null : (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={a - ((a - x) * 19) / q}
              y2={b - ((b - y) * 19) / q}
              markerEnd={binary ? undefined : "url(#" + id + ")"}
            />
          )
        })}
        {xy.map(([x, y], i) => (
          <g key={i} transform={"translate(" + x + " " + y + ")"}>
            <circle r={17} className={"fig-node " + (P[i] === i ? "root" : "")} />
            <text>{labels?.[i] || names[i]}</text>
            {P[i] === i && !binary && (
              <text className="fig-rank" y={-27}>
                {(ro ? "rang " : "rank ") + ranks[i]}
              </text>
            )}
          </g>
        ))}
      </svg>
    )
  }
  if (pic.kind === "circuit")
    return (
      <svg
        viewBox="0 0 460 174"
        className="fig-graph"
        role="img"
        aria-label={pic.a + " " + pic.op + " " + pic.b + " → P, P NAND " + pic.c + " → Q"}
      >
        <path
          d="M72 34H114 M72 82H114 M210 58H284 M72 139H248V106H284 M380 82H414"
          fill="none"
          stroke="#42667a"
          strokeWidth="2"
        />
        <rect x={114} y={17} width={96} height={82} rx={13} className="fig-node" />
        <rect x={284} y={42} width={96} height={80} rx={13} className="fig-node" />
        <text x={40} y={34}>
          A={pic.a}
        </text>
        <text x={40} y={82}>
          B={pic.b}
        </text>
        <text x={40} y={139}>
          C={pic.c}
        </text>
        <text x={162} y={58}>
          {pic.op}
        </text>
        <text x={247} y={39}>
          P
        </text>
        <text x={332} y={82}>
          NAND
        </text>
        <text x={434} y={82}>
          Q
        </text>
      </svg>
    )
  if (pic.kind === "series")
    return (
      <svg
        viewBox="0 0 450 175"
        className="fig-graph"
        role="img"
        aria-label={"U = " + pic.u + " V, R₁ = " + pic.a + " Ω, R₂ = " + pic.b + " Ω"}
      >
        <path
          d="M66 90V52H389V143H66V107 M47 90H85 M56 107H76"
          stroke="#42667a"
          fill="none"
          strokeWidth="2.5"
        />
        <rect x={116} y={38} width={90} height={28} className="fig-node" />
        <rect x={256} y={38} width={90} height={28} className="fig-node" />
        <text x={161} y={19}>
          R₁ = {pic.a} Ω
        </text>
        <text x={301} y={19}>
          R₂ = {pic.b} Ω
        </text>
        <text x={143} y={99}>
          {pic.u} V
        </text>
        <text x={27} y={90}>
          +
        </text>
        <text x={27} y={108}>
          −
        </text>
        <text x={298} y={116}>
          {pic.askVoltage ? "U₂ = ?" : "I = ?"}
        </text>
      </svg>
    )
  const end = pic.y + pic.slope * 2
  return (
    <svg
      viewBox="0 0 375 246"
      className="fig-graph"
      role="img"
      aria-label={"(0," + pic.y + "), (2," + end + ")"}
    >
      <path d="M46 15V216H352" stroke="#42667a" strokeWidth="2" fill="none" />
      {[0, 1, 2].map((i) => {
        const x = 46 + 130 * i,
          y = 216 - 16 * (pic.y + pic.slope * i)
        return (
          <g key={i}>
            <path d={"M46 " + y + " H" + x + " V216"} fill="none" stroke="#88a4ae" strokeDasharray="4" />
            <text x={x} y={233}>
              {i}
            </text>
            <text x={21} y={y}>
              {pic.y + i * pic.slope}
            </text>
            <circle cx={x} cy={y} r={5} fill="#007953" />
          </g>
        )
      })}
      <line x1={46} x2={306} y1={216 - pic.y * 16} y2={216 - end * 16} />
    </svg>
  )
}
