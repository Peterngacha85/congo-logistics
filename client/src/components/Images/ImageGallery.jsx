import { useCallback, useEffect, useState } from 'react'
import { imageService } from '../../services/imageService'
import { useNotification } from '../../hooks/useNotification'
import { IMAGE_ACCEPT, IMAGE_CATEGORY_LABELS, IMAGE_HINT, validateImage } from '../../utils/images'
import { formatDate } from '../../utils/formatters'
import LoadingSpinner from '../Common/LoadingSpinner'

// Shows a record's images grouped by type. The server decides which types can
// be added and which images can be deleted by the current user.
export default function ImageGallery({ entityType, entityId, refreshKey = 0, onChange }) {
  const { showNotification } = useNotification()
  const [images, setImages] = useState([])
  const [uploadCategories, setUploadCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [busyCategory, setBusyCategory] = useState(null)

  const load = useCallback(async () => {
    try {
      const { data } = await imageService.getImages(entityType, entityId)
      setImages(data.data)
      setUploadCategories(data.uploadCategories)
    } catch {
      showNotification('Failed to load images', 'error')
    } finally {
      setIsLoading(false)
    }
  }, [entityType, entityId])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const run = async (category, action, successMessage, failureMessage) => {
    setBusyCategory(category)
    try {
      await action()
      showNotification(successMessage, 'success')
      await load()
      onChange?.()
    } catch (err) {
      showNotification(err.response?.data?.error?.message || failureMessage, 'error')
    } finally {
      setBusyCategory(null)
    }
  }

  const handleFile = (category) => (event) => {
    const file = event.target.files[0]
    event.target.value = '' // lets the same file be picked again after an error
    if (!file) return
    const problem = validateImage(file)
    if (problem) {
      showNotification(problem, 'error')
      return
    }
    run(
      category,
      () => imageService.uploadImage(entityType, entityId, category, file),
      'Image uploaded',
      'Failed to upload image'
    )
  }

  const handleDelete = (image) => {
    if (!window.confirm('Delete this image? This cannot be undone.')) return
    run(image.category, () => imageService.deleteImage(image._id), 'Image deleted', 'Failed to delete image')
  }

  if (isLoading) return <LoadingSpinner className="py-6" />

  const categories = Object.keys(IMAGE_CATEGORY_LABELS).filter(
    (c) => uploadCategories.includes(c) || images.some((image) => image.category === c)
  )
  if (categories.length === 0) return <p className="text-sm text-slate-500">No images yet.</p>

  return (
    <div className="flex flex-col gap-5">
      {uploadCategories.length > 0 && <p className="text-xs text-slate-500">{IMAGE_HINT}</p>}
      {categories.map((category) => {
        const label = IMAGE_CATEGORY_LABELS[category]
        const items = images.filter((image) => image.category === category)
        const isBusy = busyCategory === category
        return (
          <div key={category}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="text-sm font-medium text-slate-700">{label}</h3>
              {uploadCategories.includes(category) && (
                <label
                  className={`rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus-within:ring-2 focus-within:ring-primary-600 ${
                    busyCategory ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-slate-100'
                  }`}
                >
                  {isBusy ? 'Please wait...' : 'Add image'}
                  <input
                    type="file"
                    accept={IMAGE_ACCEPT}
                    aria-label={`Add image: ${label}`}
                    disabled={!!busyCategory}
                    onChange={handleFile(category)}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
            {items.length === 0 ? (
              <p className="text-sm text-slate-400">None added</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {items.map((image) => (
                  <li key={image._id} className="overflow-hidden rounded-lg border border-slate-200">
                    <a href={imageService.fileUrl(image._id)} target="_blank" rel="noreferrer">
                      <img
                        src={imageService.thumbnailUrl(image._id)}
                        alt={`${label}, added ${formatDate(image.createdAt)}`}
                        loading="lazy"
                        className="aspect-square w-full bg-slate-100 object-cover"
                      />
                    </a>
                    <div className="flex items-start justify-between gap-2 p-2 text-xs text-slate-500">
                      <span>
                        {image.uploadedByName}
                        <br />
                        {formatDate(image.createdAt)}
                      </span>
                      {image.canDelete && (
                        <button
                          type="button"
                          disabled={!!busyCategory}
                          onClick={() => handleDelete(image)}
                          className="cursor-pointer text-red-600 hover:underline disabled:opacity-50"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}
