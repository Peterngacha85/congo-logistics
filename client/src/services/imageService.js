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
