// Tracks whether the server has yet to answer its first request for a while -
// free hosting sleeps when idle and takes up to a minute to start.
const SLOW_AFTER_MS = 3000
// Once the server has answered, it is awake for at least this long.
const AWAKE_FOR_MS = 10 * 60 * 1000

let isSlow = false
let pending = 0
let timer = null
let lastResponseAt = 0
const listeners = new Set()

function setIsSlow(value) {
  if (isSlow === value) return
  isSlow = value
  listeners.forEach((listener) => listener())
}

export function requestStarted() {
  pending += 1
  if (timer || Date.now() - lastResponseAt < AWAKE_FOR_MS) return
  timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
}

export function requestFinished(gotResponse) {
  pending -= 1
  if (gotResponse) lastResponseAt = Date.now()
  if (gotResponse || pending === 0) {
    clearTimeout(timer)
    timer = null
    setIsSlow(false)
  }
}

export const getIsServerSlow = () => isSlow

export function subscribeToSlowServer(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
