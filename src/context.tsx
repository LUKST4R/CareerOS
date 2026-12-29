import React, { createContext, useContext } from "react"
import { ChevronRight, X } from "lucide-react"
import type { Student, T, Store, Job } from "./core"
export const Ctx = createContext<{
  t: T
  s: Student
  store: Store
  update: (p: Partial<Student>) => void
  save: (p: Partial<Store>) => void
  go: (page: string, arg?: string) => void
  modal: (val: string) => void
  toast: (msg: string) => void
  arg: string
  cloud: string
  isAdmin: boolean
  login: string
  page: string
  inspect: (j: Job) => void
}>(null!)
export const useApp = () => useContext(Ctx)
export function Dialog({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: React.ReactNode
  wide?: boolean
}) {
  const ref = React.useRef<HTMLDialogElement>(null)
  React.useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section>
        <header className="row">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X size={21} />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}
export function Bar({ val }: { val: number }) {
  return (
    <div className="bar">
      <span style={{ width: Math.max(0, Math.min(val, 100)) + "%" }} />
    </div>
  )
}
export function Page({
  title,
  desc,
  action,
  children,
}: {
  title: string
  desc: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <>
      <div className="row heading">
        <div>
          <h1>{title}</h1>
          <p>{desc}</p>
        </div>
        {action}
      </div>
      {children}
    </>
  )
}
export function Tags({ items, good = [] }: { items: string[]; good?: string[] }) {
  return (
    <div className="tags">
      {items.map((k) => (
        <span className={good.includes(k) ? "tag green" : "tag"} key={k}>
          {k}
        </span>
      ))}
    </div>
  )
}
export function Score({ label, val }: { label: string; val: number }) {
  return (
    <div className="score">
      <div className="row">
        <span>{label}</span>
        <b>{val}%</b>
      </div>
      <Bar val={val} />
    </div>
  )
}
export function Item({
  icon,
  title,
  sub,
  click,
  color = "green",
}: {
  icon: React.ReactNode
  title: string
  sub: string
  click: () => void
  color?: string
}) {
  return (
    <button className="item" onClick={click}>
      <span className={"tile " + color}>{icon}</span>
      <span className="grow">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <ChevronRight size={17} />
    </button>
  )
}
export function Git({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size}>
      <path d="M12 .7a11.5 11.5 0 0 0-3.63 22.41c.58.11.79-.25.79-.55v-2.14c-3.2.69-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.02 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.12-3.05 0 0 .97-.31 3.17 1.18a11.05 11.05 0 0 1 5.78 0c2.21-1.49 3.17-1.18 3.17-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.14c0 .3.21.67.8.55A11.5 11.5 0 0 0 12 .7Z" />
    </svg>
  )
}
