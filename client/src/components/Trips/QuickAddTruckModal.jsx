import { useState } from 'react'
import { useForm } from 'react-hook-form'
import Modal from '../Common/Modal'
import Button from '../Common/Button'
import ImagePicker from '../Images/ImagePicker'

export default function QuickAddTruckModal({ isOpen, onClose, onCreated }) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm()

  const [images, setImages] = useState({})

  const onSubmit = async (values) => {
    await onCreated({ ...values, images })
    reset()
    setImages({})
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add a New Truck">
      <p className="mb-4 text-sm text-slate-500">
        This truck will be submitted for admin approval and won't be selectable on a trip until then.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Truck Number</label>
          <input {...register('truckNumber', { required: true })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Trailer Number (optional)</label>
          <input {...register('trailerNumber')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <ImagePicker categories={['TRUCK_PHOTO']} value={images} onChange={setImages} />
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Submit for Approval
          </Button>
        </div>
      </form>
    </Modal>
  )
}
