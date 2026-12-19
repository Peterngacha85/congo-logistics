import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useNotification } from '../../hooks/useNotification'
import Button from './Button'
import Modal from './Modal'
import SoundToggle from './SoundToggle'
import Avatar from '../Images/Avatar'
import ImageGallery from '../Images/ImageGallery'

export default function Header() {
  const { user, logout, refreshUser } = useAuth()
  const { showNotification } = useNotification()
  const navigate = useNavigate()
  const [isPhotoOpen, setIsPhotoOpen] = useState(false)

  const handleLogout = async () => {
    const redirectTo = user?.role === 'SUPER_ADMIN' ? '/admin/login' : '/login'
    await logout()
    showNotification('Logged out successfully', 'success')
    navigate(redirectTo)
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-primary-800 bg-primary-600 px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-md bg-white px-2 py-1">
            <img src="/logo.png" alt="Congo Logistics" className="h-8 w-auto" />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <SoundToggle />
          <div className="text-right">
            <p className="text-sm font-medium text-white">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-primary-100">{user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Branch Manager'}</p>
          </div>
          <button
            type="button"
            onClick={() => setIsPhotoOpen(true)}
            aria-label="Change profile photo"
            title="Change profile photo"
            className="cursor-pointer rounded-full"
          >
            <Avatar user={user} />
          </button>
          <Button variant="secondary" onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </header>
      <Modal isOpen={isPhotoOpen} onClose={() => setIsPhotoOpen(false)} title="Profile Photo">
        <p className="mb-3 text-sm text-slate-500">Adding a new photo replaces the current one.</p>
        <ImageGallery entityType="USER" entityId={user?._id} onChange={refreshUser} />
      </Modal>
    </>
  )
}
