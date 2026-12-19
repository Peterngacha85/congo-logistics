import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { editManagerSchema } from '../../utils/validators'
import Modal from '../Common/Modal'
import Button from '../Common/Button'
import PasswordInput from '../Common/PasswordInput'

const INPUT_CLASS = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'

function EditManagerForm({ user, branches, onSubmit, onClose }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(editManagerSchema),
    defaultValues: {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone || '',
      branchId: user.branchId || '',
      password: ''
    }
  })

  const field = (name, label, type = 'text') => (
    <div>
      <label htmlFor={`edit-${name}`} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input id={`edit-${name}`} type={type} {...register(name)} className={INPUT_CLASS} />
      {errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name].message}</p>}
    </div>
  )

  // A blank password means "keep the current one", so it isn't sent at all.
  const submit = ({ password, ...values }) => onSubmit(user._id, password ? { ...values, password } : values)

  return (
    <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        {field('firstName', 'First Name')}
        {field('lastName', 'Last Name')}
      </div>
      {field('email', 'Email', 'email')}
      {field('phone', 'Phone (optional)')}
      <div>
        <label htmlFor="edit-branchId" className="mb-1 block text-sm font-medium text-slate-700">
          Branch
        </label>
        <select id="edit-branchId" {...register('branchId')} className={INPUT_CLASS}>
          <option value="">Select a branch</option>
          {branches.map((b) => (
            <option key={b._id} value={b._id}>
              {b.branchName}
            </option>
          ))}
        </select>
        {errors.branchId && <p className="mt-1 text-xs text-red-600">{errors.branchId.message}</p>}
      </div>
      <div>
        <PasswordInput
          label="New Password (optional)"
          registration={register('password')}
          error={errors.password}
          autoComplete="new-password"
        />
        <p className="mt-1 text-xs text-slate-500">
          Leave blank to keep the current password. Changing it logs this manager out everywhere.
        </p>
      </div>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Save Changes
        </Button>
      </div>
    </form>
  )
}

export default function EditManagerModal({ user, branches, onSubmit, onClose }) {
  return (
    <Modal isOpen={!!user} onClose={onClose} title="Edit Branch Manager">
      {user && <EditManagerForm key={user._id} user={user} branches={branches} onSubmit={onSubmit} onClose={onClose} />}
    </Modal>
  )
}
