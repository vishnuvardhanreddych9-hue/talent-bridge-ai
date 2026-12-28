import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Navbar from '../components/Navbar.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { requestsAPI, matchingAPI } from '../api/index.js'
import { useAuth } from '../context/AuthContext.jsx'
import toast from 'react-hot-toast'
import { ArrowLeftIcon, UserCircleIcon, SparklesIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'

const STATUS_STEPS = ['open', 'in_progress', 'completed']
const STATUS_LABELS = {
  open: { label: 'Open', color: 'bg-green-100 text-green-700 border-green-200' },
  matched: { label: 'Matched', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  in_progress: { label: 'In Progress', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  completed: { label: 'Completed', color: 'bg-gray-100 text-gray-600 border-gray-200' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-600 border-red-200' },
}

export default function RequestDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: request, isLoading } = useQuery({
    queryKey: ['request', id],
    queryFn: () => requestsAPI.get(id).then(r => r.data),
  })

  const { data: matches = [], isLoading: loadingMatches, refetch: refetchMatches } = useQuery({
    queryKey: ['matches', id],
    queryFn: () => matchingAPI.getMatches(id).then(r => r.data),
    enabled: false,
  })

  const acceptMutation = useMutation({
    mutationFn: () => requestsAPI.accept(id),
    onSuccess: () => {
      toast.success('You\'re now volunteering for this request! 🤝')
      qc.invalidateQueries(['request', id])
      qc.invalidateQueries(['my-volunteering'])
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Could not accept request'),
  })

  const confirmMutation = useMutation({
    mutationFn: () => requestsAPI.confirm(id),
    onSuccess: (res) => {
      const both = res.data.status === 'completed'
      toast.success(both
        ? '🎉 Task fully verified! Contribution recorded.'
        : 'Your confirmation saved — waiting for the other party to confirm'
      )
      qc.invalidateQueries(['request', id])
      qc.invalidateQueries(['portfolio'])
      qc.invalidateQueries(['my-badges'])
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Could not confirm'),
  })

  const cancelMutation = useMutation({
    mutationFn: () => requestsAPI.cancel(id),
    onSuccess: () => {
      toast.success('Request cancelled')
      navigate('/requests')
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Cannot cancel'),
  })

  if (isLoading) return <div className="min-h-screen bg-gray-50"><Navbar /><LoadingSpinner text="Loading..." /></div>
  if (!request) return null

  const isRequester = request.requester_id === user?.id
  const isVolunteer = request.volunteer_id === user?.id
  const status = request.status?.toLowerCase()
  const statusInfo = STATUS_LABELS[status] || STATUS_LABELS.open

  const myConfirmed = isRequester ? request.requester_confirmed : isVolunteer ? request.volunteer_confirmed : false
  const otherConfirmed = isRequester ? request.volunteer_confirmed : isVolunteer ? request.requester_confirmed : false
  const canConfirm = (isRequester || isVolunteer) && status === 'in_progress' && !myConfirmed
  const canAccept = !isRequester && !isVolunteer && status === 'open'

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeftIcon className="w-4 h-4" /> Back
        </button>

        {/* Main Request Card */}
        <div className="card mb-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <h1 className="text-xl font-bold text-gray-900">{request.title}</h1>
            <span className={clsx('text-sm font-medium px-3 py-1 rounded-full border flex-shrink-0', statusInfo.color)}>
              {statusInfo.label}
            </span>
          </div>

          <p className="text-gray-600 leading-relaxed mb-4">{request.description}</p>

          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            {request.skill && (
              <span className="flex items-center gap-1">
                🎯 <strong>{request.skill.name}</strong> ({request.skill.category})
              </span>
            )}
            {request.location && <span>📍 {request.location}</span>}
            <span>⚡ {request.urgency}</span>
            <span>🕐 {new Date(request.created_at).toLocaleDateString('en-US', { dateStyle: 'medium' })}</span>
          </div>

          {request.requester && (
            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
                {request.requester.full_name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">{request.requester.full_name}</p>
                {request.requester.location && <p className="text-xs text-gray-500">📍 {request.requester.location}</p>}
              </div>
            </div>
          )}
        </div>

        {/* Completion Verification Panel */}
        {(isRequester || isVolunteer) && status === 'in_progress' && (
          <div className="card mb-6 border-2 border-blue-100 bg-blue-50">
            <h3 className="font-semibold text-blue-900 mb-2">Task Completion Verification</h3>
            <div className="flex gap-4 text-sm mb-4">
              <div className={clsx('flex items-center gap-1.5', request.requester_confirmed ? 'text-green-600' : 'text-gray-500')}>
                {request.requester_confirmed ? '✅' : '⏳'} Requester confirmed
              </div>
              <div className={clsx('flex items-center gap-1.5', request.volunteer_confirmed ? 'text-green-600' : 'text-gray-500')}>
                {request.volunteer_confirmed ? '✅' : '⏳'} Volunteer confirmed
              </div>
            </div>
            {canConfirm ? (
              <button
                onClick={() => confirmMutation.mutate()}
                disabled={confirmMutation.isPending}
                className="btn-success"
              >
                {confirmMutation.isPending ? 'Confirming...' : '✅ I Confirm Task is Complete'}
              </button>
            ) : myConfirmed ? (
              <p className="text-sm text-blue-700">
                ✅ You confirmed completion.{!otherConfirmed && ' Waiting for the other party to confirm…'}
              </p>
            ) : null}
          </div>
        )}

        {status === 'completed' && (
          <div className="card mb-6 border-2 border-green-100 bg-green-50 text-center py-6">
            <p className="text-4xl mb-2">🎉</p>
            <h3 className="font-bold text-green-800 text-lg">Task Successfully Completed!</h3>
            <p className="text-green-700 text-sm mt-1">
              Contribution recorded on{' '}
              {new Date(request.completed_at).toLocaleDateString('en-US', { dateStyle: 'long' })}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mb-6">
          {canAccept && (
            <button
              onClick={() => acceptMutation.mutate()}
              disabled={acceptMutation.isPending}
              className="btn-success flex-1 py-3 text-base"
            >
              {acceptMutation.isPending ? 'Accepting...' : '🤝 Volunteer to Help'}
            </button>
          )}
          {isRequester && status === 'open' && (
            <button
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              className="btn-secondary text-red-600 border-red-200 hover:bg-red-50"
            >
              Cancel Request
            </button>
          )}
        </div>

        {/* AI Match Panel */}
        {isRequester && status === 'open' && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  <SparklesIcon className="w-5 h-5 text-blue-600" />
                  AI Volunteer Matches
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Powered by TF-IDF skill matching — real algorithm, transparent results
                </p>
              </div>
              <button
                onClick={() => refetchMatches()}
                disabled={loadingMatches}
                className="btn-secondary text-sm"
              >
                {loadingMatches ? 'Finding...' : '🔍 Find Volunteers'}
              </button>
            </div>

            {loadingMatches ? (
              <LoadingSpinner size="sm" text="AI is analyzing your request..." />
            ) : matches.length > 0 ? (
              <div className="space-y-3">
                {matches.map((m, i) => (
                  <div key={m.volunteer_id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">{m.volunteer_name}</p>
                      {m.volunteer_location && <p className="text-xs text-gray-500">📍 {m.volunteer_location}</p>}
                      <div className="flex flex-wrap gap-1 mt-1">
                        {m.skills.slice(0, 4).map(s => (
                          <span key={s} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-blue-600">
                        {(m.match_score * 100).toFixed(0)}%
                      </p>
                      <p className="text-xs text-gray-400">match</p>
                    </div>
                  </div>
                ))}
                <p className="text-xs text-gray-400 text-center mt-2">
                  ℹ️ Volunteers listed here can independently browse and accept requests
                </p>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}

