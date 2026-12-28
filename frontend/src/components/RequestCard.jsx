import clsx from 'clsx'

const statusColors = {
  open: 'bg-green-100 text-green-700 border-green-200',
  matched: 'bg-blue-100 text-blue-700 border-blue-200',
  in_progress: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  completed: 'bg-gray-100 text-gray-600 border-gray-200',
  cancelled: 'bg-red-100 text-red-700 border-red-200',
}

const urgencyColors = {
  low: 'bg-gray-100 text-gray-600',
  normal: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
}

export default function RequestCard({ request, onClick }) {
  const status = request.status?.toLowerCase()
  const urgency = request.urgency?.toLowerCase()

  return (
    <div
      onClick={onClick}
      className="card hover:shadow-md transition-shadow cursor-pointer group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
            {request.title}
          </h3>
          <p className="text-sm text-gray-500 mt-1 line-clamp-2">{request.description}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full border', statusColors[status])}>
            {status?.replace('_', ' ')}
          </span>
          <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full', urgencyColors[urgency])}>
            {urgency}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
        {request.skill && (
          <span className="flex items-center gap-1">
            🎯 {request.skill.name}
          </span>
        )}
        {request.location && (
          <span className="flex items-center gap-1">
            📍 {request.location}
          </span>
        )}
        <span className="ml-auto">
          {new Date(request.created_at).toLocaleDateString()}
        </span>
      </div>
    </div>
  )
}

