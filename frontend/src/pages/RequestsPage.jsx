import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import RequestCard from '../components/RequestCard.jsx'
import EmptyState from '../components/EmptyState.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { requestsAPI, skillsAPI } from '../api/index.js'
import { Link } from 'react-router-dom'
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline'

const STATUS_OPTIONS = ['', 'open', 'in_progress', 'matched', 'completed']
const URGENCY_LABELS = { low: '🟢', normal: '🔵', high: '🟠', urgent: '🔴' }

export default function RequestsPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState('open')
  const [skillId, setSkillId] = useState('')
  const [search, setSearch] = useState('')

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['requests', status, skillId],
    queryFn: () => requestsAPI.list({
      ...(status && { status }),
      ...(skillId && { skill_id: skillId }),
    }).then(r => r.data),
  })

  const { data: skills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: () => skillsAPI.list().then(r => r.data),
  })

  const filtered = search
    ? requests.filter(r =>
        r.title.toLowerCase().includes(search.toLowerCase()) ||
        r.description.toLowerCase().includes(search.toLowerCase())
      )
    : requests

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Help Requests</h1>
            <p className="text-gray-500 text-sm mt-1">Browse open requests and offer your skills</p>
          </div>
          <Link to="/requests/new" className="btn-primary text-sm">
            + Post Request
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                className="input-field pl-9"
                placeholder="Search requests..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select
              className="input-field sm:w-40"
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="matched">Matched</option>
              <option value="completed">Completed</option>
            </select>
            <select
              className="input-field sm:w-48"
              value={skillId}
              onChange={e => setSkillId(e.target.value)}
            >
              <option value="">All Skills</option>
              {skills.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>

        {isLoading ? (
          <LoadingSpinner text="Loading requests..." />
        ) : filtered.length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-gray-500 mb-2">{filtered.length} request{filtered.length !== 1 ? 's' : ''} found</p>
            {filtered.map(r => (
              <RequestCard
                key={r.id}
                request={r}
                onClick={() => navigate(`/requests/${r.id}`)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="🔍"
            title="No requests found"
            subtitle={
              status === 'open'
                ? 'No open requests match your filters. Try adjusting filters or post a new request.'
                : 'No requests match your current filters.'
            }
            action={
              <div className="flex gap-3">
                <button onClick={() => { setStatus('open'); setSkillId(''); setSearch('') }} className="btn-secondary text-sm">
                  Clear Filters
                </button>
                <Link to="/requests/new" className="btn-primary text-sm">Post a Request</Link>
              </div>
            }
          />
        )}
      </div>
    </div>
  )
}

