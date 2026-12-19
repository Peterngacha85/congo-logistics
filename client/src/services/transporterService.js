import api from './api'
import { createWithImages } from './imageService'

export const transporterService = {
  getTransporters: (params = {}) => api.get('/transporters', { params }),
  createTransporter: (data) => createWithImages('/transporters', 'TRANSPORTER', data),
  updateTransporter: (transporterId, updates) => api.put(`/transporters/${transporterId}`, updates),
  approveTransporter: (transporterId) => api.put(`/transporters/${transporterId}/approve`),
  deleteTransporter: (transporterId) => api.delete(`/transporters/${transporterId}`)
}
