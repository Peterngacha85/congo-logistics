const ROLES = Object.freeze({
  SUPER_ADMIN: 'SUPER_ADMIN',
  BRANCH_MANAGER: 'BRANCH_MANAGER'
});

const TRIP_STATUS = Object.freeze({
  PENDING: 'PENDING',
  ASSIGNED: 'ASSIGNED',
  IN_TRANSIT: 'IN_TRANSIT',
  COMPLETED: 'COMPLETED',
  INVOICED: 'INVOICED',
  PAID: 'PAID'
});

const TRIP_STATUS_ORDER = [
  TRIP_STATUS.PENDING,
  TRIP_STATUS.ASSIGNED,
  TRIP_STATUS.IN_TRANSIT,
  TRIP_STATUS.COMPLETED,
  TRIP_STATUS.INVOICED,
  TRIP_STATUS.PAID
];

// Allowed forward transitions via PUT /trips/:id/status.
// INVOICED and PAID have their own dedicated endpoints (approve, mark-paid).
const ALLOWED_STATUS_TRANSITIONS = {
  PENDING: ['ASSIGNED'],
  ASSIGNED: ['IN_TRANSIT'],
  IN_TRANSIT: ['COMPLETED'],
  COMPLETED: [],
  INVOICED: [],
  PAID: []
};

const PAYMENT_METHODS = Object.freeze({
  MOBILE_MONEY: 'MOBILE_MONEY',
  BANK_TRANSFER: 'BANK_TRANSFER',
  CASH: 'CASH'
});

const USER_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  SUSPENDED: 'SUSPENDED',
  PENDING_APPROVAL: 'PENDING_APPROVAL'
});

const INVOICE_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  ISSUED: 'ISSUED',
  PAID: 'PAID',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  OVERDUE: 'OVERDUE'
});

const AUDIT_ACTIONS = Object.freeze({
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  STATUS_CHANGE: 'STATUS_CHANGE',
  APPROVE: 'APPROVE',
  INVOICE: 'INVOICE',
  MARK_PAID: 'MARK_PAID'
});

const SOCKET_EVENTS = Object.freeze({
  MANAGER_REGISTERED: 'manager:registered',
  MANAGER_APPROVED: 'manager:approved',
  MANAGER_REJECTED: 'manager:rejected',
  TRIP_CREATED: 'trip:created',
  TRIP_UPDATED: 'trip:updated',
  TRIP_STATUS_CHANGED: 'trip:statusChanged',
  TRIP_INVOICED: 'trip:invoiced',
  TRIP_PAID: 'trip:paid',
  TRIP_DELETED: 'trip:deleted',
  TRUCK_REGISTERED: 'truck:registered',
  TRUCK_APPROVED: 'truck:approved',
  TRUCK_REJECTED: 'truck:rejected',
  TRANSPORTER_REGISTERED: 'transporter:registered',
  TRANSPORTER_APPROVED: 'transporter:approved',
  TRANSPORTER_REJECTED: 'transporter:rejected'
});

// Which kinds of image each record type can hold.
const IMAGE_CATEGORIES = Object.freeze({
  TRIP: ['DELIVERY_NOTE', 'LOADING_PHOTO', 'FUEL_RECEIPT', 'PAYMENT_PROOF'],
  TRUCK: ['TRUCK_PHOTO'],
  TRANSPORTER: ['DRIVER_PHOTO', 'DRIVER_LICENCE'],
  USER: ['PROFILE_PHOTO']
});

const SERVICE_FEE_RATE = 0.05;

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME_MS = 30 * 60 * 1000; // 30 minutes

module.exports = {
  ROLES,
  TRIP_STATUS,
  TRIP_STATUS_ORDER,
  ALLOWED_STATUS_TRANSITIONS,
  PAYMENT_METHODS,
  USER_STATUS,
  INVOICE_STATUS,
  AUDIT_ACTIONS,
  SOCKET_EVENTS,
  IMAGE_CATEGORIES,
  SERVICE_FEE_RATE,
  MAX_LOGIN_ATTEMPTS,
  LOCK_TIME_MS
};
