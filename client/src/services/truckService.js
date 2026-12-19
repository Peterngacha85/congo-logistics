import api from './api'
import { createWithImages } from './imageService'

export const truckService = {
  getTrucks: (params = {}) => api.get('/trucks', { params }),
  createTruck: (data) => createWithImages('/trucks', 'TRUCK', data),
  updateTruck: (truckId, updates) => api.put(`/trucks/${truckId}`, updates),
  approveTruck: (truckId) => api.put(`/trucks/${truckId}/approve`),
  deleteTruck: (truckId) => api.delete(`/trucks/${truckId}`)
}
