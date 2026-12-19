import { useForm } from 'react-hook-form'
import Modal from './Modal'
import Button from './Button'

const INPUT_CLASS = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'

function EditRecordForm({ record, fields, onSubmit, onClose }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({ defaultValues: Object.fromEntries(fields.map((f) => [f.name, record[f.name] || ''])) })

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(record._id, values))} className="flex flex-col gap-4">
      {fields.map(({ name, label, type = 'text', required, options }) => {
        const registration = register(name, {
          validate: (value) => !required || !!value.trim() || `${label} is required`
        })
        return (
          <div key={name}>
            <label htmlFor={`edit-${name}`} className="mb-1 block text-sm font-medium text-slate-700">
              {label}
            </label>
            {options ? (
              <select id={`edit-${name}`} {...registration} className={INPUT_CLASS}>
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input id={`edit-${name}`} type={type} {...registration} className={INPUT_CLASS} />
            )}
            {errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name].message}</p>}
          </div>
        )
      })}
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

// Edits the listed fields of `record`; open whenever a record is given.
export default function EditRecordModal({ title, record, fields, onSubmit, onClose }) {
  return (
    <Modal isOpen={!!record} onClose={onClose} title={title}>
      {record && (
        <EditRecordForm key={record._id} record={record} fields={fields} onSubmit={onSubmit} onClose={onClose} />
      )}
    </Modal>
  )
}
