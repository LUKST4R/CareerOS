import { problem, subjects, generateExam, courseValues, type Definition, type Problem } from "./visual.ts"
import { extra, generateExtra } from "./extra.ts"
const syllabus = `
af prim kruskal union budget hash hash2 order pivot merge count heap sort dp lcs greedy amort growth maxflow match avl avlTree bstTrace dagPaths walk paths tree search queue recurrence
adaptive observer grad step pi state margin
agents astar qlearn rules match
ai astar rules distance ml neural qlearn bayes incident layers
aicyber incident ml bayes security audit partitions riskLoss
aid astar neural rules grad distance qlearn
aimath dot matrix eigen grad bayes rank stats
algebra matrix rank eigen dot transform complex
analog opamp div rc parallelR physics
arch pipelineCPU cache asmTrace mask binary page speed
archsafe asmTrace page mask audit security
asm asmTrace mask binary seek memory
assess ped learn mean study
automata dfa postfix compilation logicQuery
bigdata partitions scaling quorum through latency join
blockchain ledger cryptoUse quorum security
building plc sensorGain ctrl tank petriNet
c sumC ptr code calls seek list memory mask search sort
cad scale transform project dot
car force gear servo ctrl pd
chem dilute moles
circuits opamp rc div logic flip mux parallelR
cloud scaling partitions quorum container through latency
cnc cncMove scale servo gear
comm team critical study
compiler compilation postfix dfa tree
controlmath ode eigen complex state gain matrix
crypto cryptoUse security bits
cyber security cryptoUse cyber audit riskLoss
dba index tx join sql avail
dbdesign normalize join sql index tx
dcontrol state ctrl latency quorum edf
de german germanDoc
deTech germanDoc german
deep layers dense neural conv2 frames incident
defence security asmTrace mask audit cryptoUse
defense paper study team integrity
design pattern oop checks complexity coverage
device plc gear motorSpeed pwm fluid
diff der limit calculus grad series recurrence
digital logic mux flip mask binary
discrete pi pd state sample conv
dist quorum partitions latency through avail speed
econ economics breakEven conversion mean
edtech usability learn ped sheets
elec physics parallelR div rc motorSpeed
embedded timer mask adc pwm asmTrace flip cache
en eng englishDoc
enTech englishDoc eng
engmath fourier complex ode stats series matrix
estimator observer state step avgSeries bayes
ethics integrity paper study
ethicsoft integrity team paper learn
evolve evolution cost grad
expert rules astar distance bayes
factory factoryRate petriNet critical criticalSlack plc gear
fr french frenchDoc
frTech frenchDoc french
func fold calls recurrence list
gen layers dense nlpSize text neural
graphic transform project matrix frames conv2
hybrid petriNet state plc tank
hydro fluid tank lever
ident step pidtime avgSeries gain observer
image conv2 frames median transform sample
industry plc petriNet sensorGain factoryRate timer
info bits stats bayes mean comb
int integ ode trap series
integrate api pattern tx pipeline checks
intern team critical paper study git
io timer latency through adc cache
iot sensorGain latency sample radio through adc
kernels page mask asmTrace threads edf
law business integrity
logic logic mux flip binary mask
maintain coverage complexity checks git avail
market marketMix conversion breakEven
measure adc sensorGain sample mean rc
mech lever force spring gear
media frames sample bits through conv2
micro asmTrace timer mask mux cache adc
ml distance ml bayes neural incident grad layers
mobile audit security cryptoUse cyber
model tank state ode euler gain
motor motorSpeed gear pwm buck
net net through latency bits radio
netdesign net latency through paths maxflow avail
netproject through net latency radio
network degree dagPaths walk paths maxflow match
neuron frequency neural sample avgSeries
nlp text nlpSize dense layers incident
nonlinear euler ode grad state bayes
num newton euler trap matrix grad
office sheets mean web
oop oop pattern list memory checks
optim grad cost dp greedy maxflow
os os threads sjf page edf linux
oss page sjf threads edf os
parallel speed partitions threads quorum pipelineCPU
pedagogy learn ped team
personal team learn critical
petri petriNet dfa queue
phys force spring lever physics energy
pid ctrl pi pd gain step pidtime
pm critical criticalSlack riskLoss team cost
power buck pwm div rc
process tank ctrl pi gain step
prog code sumC search sort ptr list calls
prolog logicQuery rules dfa
psych learn ped team
quality coverage complexity checks avail incident
quantum matrixQ quantumOps
reinforcement qlearn rules grad state
reliability avail riskLoss incident bayes
research study paper integrity mean
risk audit riskLoss security avail
robot servo gear transform state pd
robust margin ctrl gain state
rt edf timer sjf latency threads
sda list queue tree search sort avl avlTree bstTrace hash heap pivot walk paths
secure security audit cryptoUse cyber riskLoss
sensor sensorGain adc sample timer rc
signals sample conv energy fourier avgSeries
soft pattern coverage complexity checks git pipeline critical
special complex fourier comb ode stats
sport pace sportScore fitness
sql join sql index normalize tx
startup breakEven conversion marketMix critical business
stats mean stats bayes comb incident
struct cache binary mask asmTrace pipelineCPU logic
sys ctrl gain state step ode pidtime
sys2 state observer pi sample eigen conv
teach team ped learn
teamwork team git critical quorum
thesis paper integrity study critical
times avgSeries sample energy fourier
transaction tx quorum join index
transmit bits latency through radio sample
types compilation fold oop
ui usability react web conversion
virtual page cache container audit security
vol team critical study
vr project transform frames latency
warehouse join normalize index partitions sql
web web js react api usability
websafe security cryptoUse audit cyber api
wireless radio through bits latency
`
export const plans: Record<string, string[]> = Object.fromEntries(
  syllabus
    .trim()
    .split("\n")
    .map((line) => {
      const [key, ...topics] = line.split(" ")
      return [key, topics]
    }),
)
export const titleFor = (k: string, ro: boolean) => extra[k]?.title || subjects[k]?.[ro ? 0 : 1] || k
export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
export const isAF = (name: string) =>
  /^(af|algoritmi fundamentali|fundamental algorithms|fundamentals of algorithms)( |$)/.test(fold(name))
const terms: Record<string, RegExp> = {
  hash: /hash|dispersi|sondare/,
  hash2: /double hash|hash|dispersi|sondare dubla/,
  pivot: /quick ?sort|partitionare/,
  merge: /merge ?sort|interclasare/,
  count: /counting sort|sortare prin numarare/,
  order: /selectie|statistici de ordine|quickselect/,
  dp: /programare dinamica|rucsac|knapsack|dynamic programming/,
  lcs: /programare dinamica|subsir comun|lcs|dynamic programming/,
  greedy: /greedy|lacom/,
  amort: /amortiz|amortis/,
  growth: /recurent|recurren|master theorem/,
  maxflow: /flux maxim|maximum flow|max flow|ford fulkerson|edmonds karp/,
  match: /cuplaj|bipartit|matching/,
  avl: /avl|echilibra/,
  avlTree: /avl/,
  bstTrace: /arbore binar|arbori binari|bst/,
  list: /liste inlantuite|linked lists?/,
  pi: /regulator pi|pid/,
  pd: /regulator pd|pid/,
  sample: /esantionare|sampling/,
  conv: /convolut/,
  neural: /relu|neuron/,
  dense: /dense layer|strat dens/,
  join: /\bjoin\b/,
  petriNet: /\bpetri\b/,
  sumC: /vectori|tablouri/,
  mask: /masca de biti/,
  der: /derivat/,
  integ: /integral/,
  energy: /energia/,
  flip: /bistabil/,
  mux: /multiplex/,
  eigen: /valori proprii|eigen/,
  dfa: /automat finit/,
  cache: /\bcache\b/,
  page: /memorie virtuala/,
  critical: /drum(ul)? critic/,
}
export function selectTopics(domain: string, material: string, matched: string[], definitions: number) {
  const pool = plans[domain],
    raw = fold(material)
  const focused = pool.filter(
    (k) => matched.includes(k) || terms[k]?.test(raw) || raw.includes(fold(titleFor(k, true))),
  )
  return {
    matched: focused,
    topics: [...(focused.length ? focused : pool), ...(definitions >= 2 ? ["concepts"] : [])],
  }
}
export function createSet(
  topics: string[],
  seed: number,
  count: number,
  ro: boolean,
  defs: Definition[] = [],
  body = "",
) {
  if (!topics.some((k) => extra[k])) return generateExam(topics, seed, count, ro, defs, body)
  const values = courseValues(body),
    ids = [...new Set(topics)],
    used = new Set<string>(),
    result: Problem[] = []
  let state = seed
  const rand = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * n)
  }
  for (let round = 0; round < count * 4 && result.length < count; round++) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = rand(i + 1)
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    for (const k of ids) {
      if (k === "concepts" && round >= defs.length) continue
      const v = round + (seed % 120)
      const q = extra[k]
        ? generateExtra(k, rand(2147483647), v)
        : problem(k, rand(10000000), ro, v, defs, values)
      const sig = JSON.stringify([q.prompt, q.picture])
      if (used.has(sig)) continue
      used.add(sig)
      result.push(q)
      if (result.length >= count) break
    }
  }
  return result
}
