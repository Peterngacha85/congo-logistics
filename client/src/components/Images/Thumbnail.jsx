import { imageService } from '../../services/imageService'

// Small list-row photo that opens the record's gallery.
export default function Thumbnail({ imageId, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Photos of ${label}`}
      className="flex h-12 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-center text-[10px] text-slate-400 hover:border-primary-600"
    >
      {imageId ? (
        <img src={imageService.thumbnailUrl(imageId)} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        'No photo'
      )}
    </button>
  )
}
