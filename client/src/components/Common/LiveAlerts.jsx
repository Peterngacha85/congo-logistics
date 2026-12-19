import { useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useNotification } from '../../hooks/useNotification'
import { useSocket } from '../../hooks/useSocket'
import { playChime, unlockSound } from '../../services/sound'
import { alertsForRole } from '../../utils/liveAlerts'

// Announces what other people do, with a message and a chime, on every page.
export default function LiveAlerts() {
  const { user } = useAuth()
  const { showNotification } = useNotification()
  const socket = useSocket()
  const userId = user?._id
  const role = user?.role

  useEffect(() => {
    window.addEventListener('pointerdown', unlockSound)
    window.addEventListener('keydown', unlockSound)
    return () => {
      window.removeEventListener('pointerdown', unlockSound)
      window.removeEventListener('keydown', unlockSound)
    }
  }, [])

  useEffect(() => {
    if (!socket || !userId) return undefined
    const subscriptions = Object.entries(alertsForRole(role)).map(([event, toMessage]) => {
      const listener = (payload) => {
        if (payload.actorId === userId) return
        showNotification(toMessage(payload), 'info')
        playChime()
      }
      socket.on(event, listener)
      return () => socket.off(event, listener)
    })
    return () => subscriptions.forEach((unsubscribe) => unsubscribe())
  }, [socket, userId, role, showNotification])

  return null
}
