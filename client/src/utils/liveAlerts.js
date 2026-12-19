import { ROLES, SOCKET_EVENTS } from './constants'

const tripStatusMessage = ({ tripNumber, status }) =>
  status === 'COMPLETED'
    ? `Trip ${tripNumber} is completed and awaiting approval`
    : `Trip ${tripNumber} is now ${status.replace('_', ' ').toLowerCase()}`

const EVERYONE = {
  [SOCKET_EVENTS.TRIP_CREATED]: (p) => `New trip ${p.tripNumber}`,
  [SOCKET_EVENTS.TRIP_STATUS_CHANGED]: tripStatusMessage,
  [SOCKET_EVENTS.TRIP_INVOICED]: (p) => `Trip ${p.tripNumber} was approved and invoiced`,
  [SOCKET_EVENTS.TRIP_PAID]: (p) => `Trip ${p.tripNumber} was marked as paid`
}

const ADMIN = {
  [SOCKET_EVENTS.MANAGER_REGISTERED]: (p) => `${p.name} registered and is awaiting approval`,
  [SOCKET_EVENTS.TRUCK_REGISTERED]: (p) => `Truck ${p.truckNumber} is awaiting approval`,
  [SOCKET_EVENTS.TRANSPORTER_REGISTERED]: (p) => `Driver ${p.name} is awaiting approval`
}

const MANAGER = {
  [SOCKET_EVENTS.TRUCK_APPROVED]: (p) => `Your truck ${p.truckNumber} was approved`,
  [SOCKET_EVENTS.TRUCK_REJECTED]: (p) => `Your truck ${p.truckNumber} was rejected`,
  [SOCKET_EVENTS.TRANSPORTER_APPROVED]: (p) => `Your driver ${p.name} was approved`,
  [SOCKET_EVENTS.TRANSPORTER_REJECTED]: (p) => `Your driver ${p.name} was rejected`
}

// Socket event -> message, for events worth interrupting this role for.
export const alertsForRole = (role) => ({ ...EVERYONE, ...(role === ROLES.SUPER_ADMIN ? ADMIN : MANAGER) })
