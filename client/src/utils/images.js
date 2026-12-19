export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp'
export const IMAGE_HINT = 'Optional. JPG, PNG or WebP, up to 5 MB each.'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export const IMAGE_CATEGORY_LABELS = {
  DELIVERY_NOTE: 'Delivery Notes',
  LOADING_PHOTO: 'Loading Photos',
  FUEL_RECEIPT: 'Fuel Receipts',
  PAYMENT_PROOF: 'Payment Proof',
  TRUCK_PHOTO: 'Truck Photos',
  DRIVER_PHOTO: 'Driver Photos',
  DRIVER_LICENCE: 'Driving Licence',
  PROFILE_PHOTO: 'Profile Photo'
}

// Returns an error message, or null when the file can be uploaded.
export function validateImage(file) {
  if (!IMAGE_ACCEPT.split(',').includes(file.type)) return 'Only JPG, PNG and WebP images are allowed'
  if (file.size > MAX_IMAGE_BYTES) return 'Image must be 5 MB or smaller'
  return null
}
