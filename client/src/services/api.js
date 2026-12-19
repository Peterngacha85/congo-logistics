import axios from 'axios'
import { requestFinished, requestStarted } from './serverStatus'

// In production the API is served from the same origin as this app.
export const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1')

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true
})

// 502-504 come from the host while the server is still starting, not from the app.
export const isServerUnavailable = (error) => !error.response || [502, 503, 504].includes(error.response.status)

api.interceptors.request.use((config) => {
  requestStarted()
  return config
})
api.interceptors.response.use(
  (response) => {
    requestFinished(true)
    return response
  },
  (error) => {
    requestFinished(!isServerUnavailable(error))
    return Promise.reject(error)
  }
)

let isRefreshing = false
let pendingQueue = []

function flushQueue(error) {
  pendingQueue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve()))
  pendingQueue = []
}

// Auth uses HTTP-only cookies (set by the backend), so the browser attaches
// tokens automatically - no Authorization header wiring needed here. On a 401
// we try /auth/refresh once (which rotates the cookie) and replay the request.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status
    const isAuthRoute = originalRequest?.url?.includes('/auth/')

    if (status === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject })
        }).then(() => api(originalRequest))
      }

      isRefreshing = true
      try {
        await api.post('/auth/refresh')
        flushQueue(null)
        return api(originalRequest)
      } catch (refreshError) {
        flushQueue(refreshError)
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api
