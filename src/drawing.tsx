import { useId } from "react"
import { ArrowRight } from "lucide-react"
import type { Drawing } from "./extra"

export function DrawingView({ pic }: { pic: Drawing }) {
  const marker = "arrow" + useId().replace(/\W/g, "")
  const { style, title, labels, values: v } = pic
  const arrow = "url(#" + marker + ")"
  const low = Math.min(0, ...v),
    high = Math.max(1, ...v)
  const y = (n: number) => 179 - (139 * (n - low)) / (high - low)
  const x = (i: number) => 42 + (i * 390) / Math.max(1, v.length - 1)
  const flow = style === "flow",
    pair = style === "pair"
  const pos = flow
    ? [
        [46, 120],
        [240, 32],
        [240, 208],
        [434, 120],
      ]
    : labels.map((_, i) => [i < 4 ? 110 : 370, 28 + (i % 4) * 60])
  const arcs = flow
    ? [
        [0, 1],
        [0, 2],
        [1, 2],
        [1, 3],
        [2, 3],
      ]
    : v.flatMap((on, k) => (on ? [[Math.floor(k / 4), 4 + (k % 4)]] : []))
  const description =
    flow || pair
      ? arcs
          .map(
            ([i, j], k) => labels[i] + (flow ? " → " : " – ") + labels[j] + (flow ? " (" + v[k] + ")" : ""),
          )
          .join(", ")
      : style === "petri"
        ? "P₁ " + v[0] + ", P₂ " + v[1] + ", P₁ → T × 1, T → P₂ × " + v[2]
        : style === "bst"
          ? labels.map((s) => s || "∅").join(", ")
          : labels.map((label, i) => label + (v.length ? " = " + v[i] : "")).join(", ")
  return (
    <figure className="draw-frame">
      {title && <figcaption>{title}</figcaption>}
      {style === "blocks" ? (
        <div className="draw-steps">
          {labels.map((label, i) => (
            <div key={i}>
              {i > 0 && <ArrowRight size={17} />}
              <span>{label}</span>
            </div>
          ))}
        </div>
      ) : style === "matrix" ? (
        <div className="draw-matrix">
          {v.map((n, i) => (
            <span key={i}>{n}</span>
          ))}
        </div>
      ) : (
        <svg
          role="img"
          aria-label={title + " · " + description}
          viewBox={style === "loop" ? "0 0 480 166" : "0 0 480 240"}
        >
          <defs>
            <marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path fill="#496a7d" d="M0 0L8 4L0 8Z" />
            </marker>
          </defs>
          {style === "bst" ? (
            (() => {
              const p = [
                [240, 32],
                [130, 119],
                [350, 119],
                [69, 206],
                [186, 206],
                [294, 206],
                [411, 206],
              ]
              return (
                <>
                  {labels.map((s, i) =>
                    s && i > 0 ? (
                      <line
                        key={i}
                        x1={p[(i - 1) >> 1][0]}
                        y1={p[(i - 1) >> 1][1]}
                        x2={p[i][0]}
                        y2={p[i][1]}
                      />
                    ) : null,
                  )}
                  {labels.map((s, i) =>
                    s ? (
                      <g key={i}>
                        <circle className="fig-node" r="27" cx={p[i][0]} cy={p[i][1]} />
                        <text x={p[i][0]} y={p[i][1]}>
                          {s}
                        </text>
                      </g>
                    ) : null,
                  )}
                </>
              )
            })()
          ) : style === "dag" ? (
            <>
              {[
                [102, 118, 193, 51],
                [102, 122, 193, 189],
                [283, 51, 374, 118],
                [283, 189, 374, 122],
              ].map(([x, y, a, b], i) => (
                <line key={i} x1={x} y1={y} x2={a} y2={b} markerEnd={arrow} />
              ))}
              {[
                [61, 120],
                [238, 45],
                [238, 195],
                [419, 120],
              ].map(([x, y], i) => (
                <g key={i}>
                  <rect className="fig-node" x={x - 43} y={y - 25} width={86} height={50} rx="10" />
                  <text x={x} y={y}>
                    {labels[i]}
                  </text>
                </g>
              ))}
            </>
          ) : style === "timing" ? (
            <>
              <text x="30" y="52">
                CLK
              </text>
              <text x="30" y="147">
                D
              </text>
              <path d="M56 74h18" stroke="#496a7d" strokeWidth="2" />
              {v.map((q, i) => {
                const a = 74 + i * 57
                return (
                  <g key={i}>
                    <line x1={a} y1={15} x2={a} y2={191} strokeDasharray="4 5" opacity=".3" />
                    <path d={"M" + a + " 74V28h28V74h29"} stroke="#496a7d" strokeWidth="3" fill="none" />
                    <path
                      d={
                        "M" +
                        (a - 14) +
                        " " +
                        (q ? 120 : 170) +
                        "h57" +
                        (i < 6 ? "V" + (v[i + 1] ? 120 : 170) : "")
                      }
                      stroke="#008264"
                      strokeWidth="4"
                      fill="none"
                    />
                    <text x={a + 10} y={q ? 103 : 153}>
                      {q}
                    </text>
                    <text x={a} y={211}>
                      {i + 1}
                    </text>
                  </g>
                )
              })}
            </>
          ) : style === "petri" ? (
            <>
              <circle cx="72" cy="122" r="42" className="fig-node" />
              <circle cx="408" cy="122" r="42" className="fig-node" />
              <rect x="231" y="83" width="18" height="78" fill="#143d4b" />
              <line x1={114} y1={122} x2={230} y2={122} markerEnd={arrow} />
              <line x1={249} y1={122} x2={365} y2={122} markerEnd={arrow} />
              <text x={72} y={122}>
                {v[0]}
              </text>
              <text x={408} y={122}>
                {v[1]}
              </text>
              <text x={72} y={57}>
                P₁
              </text>
              <text x={408} y={57}>
                P₂
              </text>
              <text x={240} y={57}>
                T
              </text>
              <text x={172} y={100}>
                1
              </text>
              <text x={307} y={100}>
                {v[2]}
              </text>
            </>
          ) : style === "arm" ? (
            <>
              <path
                fill="none"
                stroke="#4c7286"
                strokeWidth="2"
                d="M75 202V20 M58 189H462"
                markerEnd={arrow}
              />
              <path fill="none" stroke="#09896a" strokeWidth="9" strokeLinecap="round" d="M75 189H290V50" />
              <path fill="none" stroke="#95b4b1" strokeWidth="2" d="M290 155h33v34" />
              <circle className="fig-node" r="11" cx={75} cy={189} />
              <circle className="fig-node" r="11" cx={290} cy={189} />
              <circle r="7" fill="#cf7b26" cx={290} cy={50} />
              <text x={55} y={25}>
                y
              </text>
              <text x={457} y={212}>
                x
              </text>
              <text x={178} y={218}>
                {labels[0]}
              </text>
              <text x={356} y={104}>
                {labels[1]}
              </text>
              <text x={336} y={45}>
                {labels[2]}
              </text>
            </>
          ) : style === "lever" ? (
            <>
              <path d="M42 92H438" strokeWidth="9" stroke="#087e6e" />
              <path d="M240 98l-24 39h48Z" fill="#48637d" />
              {[50, 430].map((x, i) => (
                <g key={x}>
                  <line x1={x} x2={x} y1={94} y2={182} markerEnd={arrow} />
                  <text x={x} y={207}>
                    {labels[i ? 3 : 0]}
                  </text>
                  <line x1={x} x2={240} y1={59} y2={59} strokeDasharray="4 4" />
                  <text x={(240 + x) / 2} y={38}>
                    {labels[i + 1]}
                  </text>
                </g>
              ))}
              <line x1={240} x2={240} y1={48} y2={70} />
            </>
          ) : style === "rc" ? (
            <>
              <path
                d="M72 110V52H354V112 M354 129V195H72V128 M49 110H95 M60 128H84 M317 112H391 M317 129H391"
                fill="none"
                stroke="#47687b"
                strokeWidth="3"
              />
              <rect className="fig-node" x={155} y={37} width={114} height={30} />
              <text x={212} y={17}>
                {labels[0]}
              </text>
              <text x={349} y={161}>
                {labels[1]}
              </text>
              <text x={40} y={90}>
                +
              </text>
              <text x={125} y={123}>
                U
              </text>
            </>
          ) : style === "neur" ? (
            <>
              <line x1={91} x2={238} y1={60} y2={121} markerEnd={arrow} />
              <line x1={91} x2={238} y1={184} y2={127} markerEnd={arrow} />
              <line x1={264} x2={264} y1={47} y2={92} markerEnd={arrow} />
              <line x1={292} x2={345} y1={123} y2={123} markerEnd={arrow} />
              <text x={48} y={53}>
                {labels[0]}
              </text>
              <text x={48} y={186}>
                {labels[1]}
              </text>
              <text x={264} y={24}>
                {labels[2]}
              </text>
              <text x={158} y={53}>
                w₁ = 2
              </text>
              <text x={164} y={190}>
                w₂ = −1
              </text>
              <circle className="fig-node" r={27} cx={265} cy={123} />
              <text x="265" y="123">
                Σ
              </text>
              <rect className="fig-node" x="346" y="99" width="91" height="48" rx="8" />
              <text x="391" y="123">
                ReLU
              </text>
            </>
          ) : flow || pair ? (
            <>
              {arcs.map(([i, j], k) => {
                const [a, b] = pos[i],
                  [c, d] = pos[j],
                  l = Math.hypot(c - a, d - b)
                return (
                  <g key={k}>
                    <line
                      x1={a}
                      y1={b}
                      x2={c - ((c - a) * 22) / l}
                      y2={d - ((d - b) * 22) / l}
                      markerEnd={flow ? arrow : undefined}
                    />
                    {flow && (
                      <text
                        className="draw-edge"
                        x={(a + c) / 2 + (a === c ? 20 : 0)}
                        y={(b + d) / 2 + (a === c ? 0 : b + d > 240 ? 16 : -16)}
                      >
                        {v[k]}
                      </text>
                    )}
                  </g>
                )
              })}
              {pos.map(([x, y], i) => (
                <g key={i}>
                  <circle cx={x} cy={y} r={20} className="fig-node" />
                  <text x={x} y={y}>
                    {labels[i]}
                  </text>
                </g>
              ))}
            </>
          ) : style === "loop" ? (
            <>
              <path
                d="M64 54H93 M137 54H170 M262 54H294 M386 54H445"
                fill="none"
                stroke="#496a7d"
                strokeWidth="2"
                markerEnd={arrow}
              />
              <line x1={64} x2={92} y1={54} y2={54} markerEnd={arrow} />
              <line x1={137} x2={170} y1={54} y2={54} markerEnd={arrow} />
              <line x1={262} x2={294} y1={54} y2={54} markerEnd={arrow} />
              <circle cx="115" cy="54" r="21" className="fig-node" />
              <text x="115" y="54">
                Σ
              </text>
              <text x="83" y="32">
                +
              </text>
              <text x="93" y="88">
                −
              </text>
              <text x="31" y="54">
                {labels[0]}
              </text>
              {[170, 294].map((x, i) => (
                <g key={x}>
                  <rect className="fig-node" x={x} y={25} width={92} height={58} rx={7} />
                  <text x={x + 46} y="54">
                    {labels[i + 1]}
                  </text>
                </g>
              ))}
              <text x="462" y="54">
                {labels[3]}
              </text>
              <circle cx={413} cy={54} r="4" fill="#496a7d" />
              <path d="M413 54V132H115V77" stroke="#496a7d" strokeWidth={2} fill="none" markerEnd={arrow} />
            </>
          ) : (
            <>
              <line x1="13" y1={y(0)} x2="468" y2={y(0)} />
              {style === "wave" && (
                <polyline
                  points={v.map((n, i) => x(i) + "," + y(n)).join(" ")}
                  fill="none"
                  stroke="#008268"
                  strokeWidth="3"
                />
              )}
              {v.map((n, i) => {
                const cx = style === "bars" ? ((i + 0.5) * 480) / v.length : x(i),
                  cy = y(n)
                return (
                  <g key={i}>
                    {style === "bars" ? (
                      <rect
                        x={cx - 124 / v.length}
                        y={Math.min(cy, y(0))}
                        width={248 / v.length}
                        height={Math.abs(cy - y(0))}
                        rx="4"
                        fill="#259782"
                      />
                    ) : (
                      <circle cx={cx} cy={cy} r="6" fill="#007963" />
                    )}
                    <text className="draw-edge" x={cx} y={cy + (n < 0 ? 17 : -17)}>
                      {n}
                    </text>
                    <text x={cx} y={220}>
                      {labels[i]}
                    </text>
                  </g>
                )
              })}
            </>
          )}
        </svg>
      )}
    </figure>
  )
}
