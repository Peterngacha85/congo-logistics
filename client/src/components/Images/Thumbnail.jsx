import { useState } from 'react'
import { imageService } from '../../services/imageService'

// Small photo of a truck or driver. With `onClick` it is a button that opens
// the record's gallery; without it, just a picture.
export default function Thumbnail({ imageId, label, onClick }) {
  const [failedId, setFailedId] = useState(null)
  const className =
    'flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-center text-[10px] text-slate-400'

  const content =
    imageId && failedId !== imageId ? (
      <img
        src={imageService.thumbnailUrl(imageId)}
        alt={onClick ? '' : `Photo of ${label}`}
        loading="lazy"
        onError={() => setFailedId(imageId)}
        className="h-full w-full object-cover"
      />
    ) : (
      'No photo'
    )

  if (!onClick) return <div className={className}>{content}</div>
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Photos of ${label}`}
      className={`${className} cursor-pointer hover:border-primary-600`}
    >
      {content}
    </button>
  )
}
