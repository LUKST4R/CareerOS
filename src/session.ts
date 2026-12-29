export let userTag = ""
export const setTag = (v: string) => {
  userTag = v
}
export const jsonHeaders = () => ({ "Content-Type": "application/json", "x-careeros-user": userTag })
