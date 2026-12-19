import { imageService } from '../../services/imageService'

export default function Avatar({ user }) {
  if (user?.profileImageId) {
    return (
      <img
        src={imageService.thumbnailUrl(user.profileImageId)}
        alt=""
        className="h-9 w-9 shrink-0 rounded-full bg-slate-200 object-cover"
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700"
    >
      {user?.firstName?.[0]}
      {user?.lastName?.[0]}
    </span>
  )
}
