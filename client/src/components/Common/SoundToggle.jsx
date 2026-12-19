import { useSyncExternalStore } from 'react'
import { getIsSoundEnabled, playChime, setIsSoundEnabled, subscribeToSound, unlockSound } from '../../services/sound'

export default function SoundToggle() {
  const isEnabled = useSyncExternalStore(subscribeToSound, getIsSoundEnabled)
  const label = isEnabled ? 'Mute notification sound' : 'Turn on notification sound'

  const handleClick = () => {
    unlockSound()
    setIsSoundEnabled(!isEnabled)
    playChime() // silent when just muted; a sample when just turned on
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white hover:bg-primary-700"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        {!isEnabled && <path d="M2 2l20 20" />}
      </svg>
    </button>
  )
}
