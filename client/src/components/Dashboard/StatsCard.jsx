import { Link } from 'react-router-dom'

export default function StatsCard({ label, value, to, accent = 'primary' }) {
  const accents = {
    primary: 'border-primary-600',
    secondary: 'border-secondary-500',
    slate: 'border-slate-400'
  }

  return (
    <Link
      to={to}
      className={`block rounded-xl border-l-4 bg-white p-5 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${accents[accent]}`}
    >
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
    </Link>
  )
}
