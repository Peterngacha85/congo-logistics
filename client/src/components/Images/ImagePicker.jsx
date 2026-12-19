import { useState } from 'react'
import { IMAGE_ACCEPT, IMAGE_CATEGORY_LABELS, IMAGE_HINT, MAX_IMAGES_PER_CATEGORY, validateImage } from '../../utils/images'

// Lets images be chosen while a record is still being created. `value` maps
// category -> File[]; the service uploads them once the record is saved.
export default function ImagePicker({ categories, value, onChange }) {
  const [error, setError] = useState(null)

  const handleAdd = (category) => (event) => {
    const picked = [...event.target.files]
    event.target.value = ''
    const valid = picked.filter((file) => !validateImage(file))
    const files = [...(value[category] || []), ...valid]
    const invalid = picked.find((file) => validateImage(file))

    if (invalid) setError(`${invalid.name}: ${validateImage(invalid)}`)
    else if (files.length > MAX_IMAGES_PER_CATEGORY) setError(`You can add up to ${MAX_IMAGES_PER_CATEGORY} images of each type`)
    else setError(null)

    onChange({ ...value, [category]: files.slice(0, MAX_IMAGES_PER_CATEGORY) })
  }

  const handleRemove = (category, index) =>
    onChange({ ...value, [category]: value[category].filter((_, i) => i !== index) })

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3">
      <p className="text-xs text-slate-500">{IMAGE_HINT}</p>
      {categories.map((category) => {
        const files = value[category] || []
        const label = IMAGE_CATEGORY_LABELS[category]
        return (
          <div key={category}>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-700">{label}</span>
              <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus-within:ring-2 focus-within:ring-primary-600 hover:bg-slate-100">
                Choose images
                <input
                  type="file"
                  multiple
                  accept={IMAGE_ACCEPT}
                  aria-label={`Choose images: ${label}`}
                  onChange={handleAdd(category)}
                  className="sr-only"
                />
              </label>
            </div>
            {files.length > 0 && (
              <ul className="mt-1 text-xs text-slate-600">
                {files.map((file, index) => (
                  <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 py-1">
                    <span className="truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemove(category, index)}
                      aria-label={`Remove ${file.name}`}
                      className="shrink-0 cursor-pointer text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
