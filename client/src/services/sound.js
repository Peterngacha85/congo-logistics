// Notification chime, generated in the browser so there is no audio file to load.
const STORAGE_KEY = 'congo-sound'
const MIN_GAP_MS = 1500 // a burst of events rings once

let context = null
let lastPlayedAt = 0
let isEnabled = readPreference()
const listeners = new Set()

function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true // storage blocked: default to on
  }
}

// Browsers block sound until the user has interacted with the page, so the
// audio context is created and resumed on the first click or key press.
export function unlockSound() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return
  context ??= new AudioContextClass()
  if (context.state !== 'running') context.resume().catch(() => {})
}

function playNote(frequency, startAt) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(0.25, startAt + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.45)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(startAt)
  oscillator.stop(startAt + 0.5)
}

export function playChime() {
  if (!isEnabled || context?.state !== 'running' || Date.now() - lastPlayedAt < MIN_GAP_MS) return
  lastPlayedAt = Date.now()
  playNote(880, context.currentTime)
  playNote(1174.66, context.currentTime + 0.15)
}

export const getIsSoundEnabled = () => isEnabled

export function setIsSoundEnabled(value) {
  isEnabled = value
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off')
  } catch {
    // storage blocked: the choice lasts until the page is reloaded
  }
  listeners.forEach((listener) => listener())
}

export function subscribeToSound(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
