import api from './api'

export const imageService = {
  getImages: (entityType, entityId) => api.get(`/images/${entityType}/${entityId}`),
  uploadImage: (entityType, entityId, category, file) => {
    const formData = new FormData()
    formData.append('image', file)
    return api.post(`/images/${entityType}/${entityId}/${category}`, formData)
  },
  deleteImage: (imageId) => api.delete(`/images/${imageId}`),
  fileUrl: (imageId) => `${api.defaults.baseURL}/images/${imageId}/file`,
  thumbnailUrl: (imageId) => `${api.defaults.baseURL}/images/${imageId}/file?size=thumb`
}

// Creates a record, then uploads any images picked in its form
// ({ category: File[] }). Resolves with the create response plus how many failed.
export async function createWithImages(url, entityType, { images = {}, ...data }) {
  const response = await api.post(url, data)
  let failedImages = 0
  for (const [category, files] of Object.entries(images)) {
    for (const file of files) {
      try {
        await imageService.uploadImage(entityType, response.data.data._id, category, file)
      } catch {
        failedImages += 1
      }
    }
  }
  return { ...response, failedImages }
}
