import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Navbar from '../components/Navbar.jsx'
import RequestCard from '../components/RequestCard.jsx'
import EmptyState from '../components/EmptyState.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { requestsAPI, contributionsAPI, badgesAPI } from '../api/index.js'
import { useNavigate } from 'react-router-dom'
import {
  TrophyIcon,
  UserGroupIcon,
  SparklesIcon,
  PlusCircleIcon,
  StarIcon,
} from '@heroicons/react/24/outline'

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const { data: myRequests = [], isLoading: loadingReqs } = useQuery({
    queryKey: ['my-requests'],
    queryFn: () => requestsAPI.myRequests().then(r => r.data),
  })

  const { data: myVolunteering = [], isLoading: loadingVol } = useQuery({
    queryKey: ['my-volunteering'],
    queryFn: () => requestsAPI.myVolunteering().then(r => r.data),
  })

  const { data: portfolio } = useQuery({
    queryKey: ['portfolio'],
    queryFn: () => contributionsAPI.portfolio().then(r => r.data),
  })

  const { data: myBadges = [] } = useQuery({
    queryKey: ['my-badges'],
    queryFn: () => badgesAPI.mine().then(r => r.data),
  })

  const { data: pendingFeedback = [] } = useQuery({
    queryKey: ['pending-feedback'],
    queryFn: () => contributionsAPI.pendingFeedback().then(r => r.data),
  })

  const activeRequests = myRequests.filter(r => r.status !== 'completed' && r.status !== 'cancelled')
  const activeVolunteering = myVolunteering.filter(r => r.status !== 'completed' && r.status !== 'cancelled')

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.full_name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 mt-1">Here's your community activity at a glance</p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="stat-card">
            <div className="flex items-center gap-2 text-green-600 mb-1">
              <TrophyIcon className="w-5 h-5" />
              <span className="text-sm font-medium">Contributions</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{portfolio?.total_tasks_completed ?? 0}</p>
            <p className="text-xs text-gray-500 mt-1">verified tasks</p>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-blue-600 mb-1">
              <UserGroupIcon className="w-5 h-5" />
              <span className="text-sm font-medium">People Helped</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{portfolio?.people_assisted ?? 0}</p>
            <p className="text-xs text-gray-500 mt-1">community members</p>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-yellow-600 mb-1">
              <StarIcon className="w-5 h-5" />
              <span className="text-sm font-medium">Avg Rating</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {portfolio?.avg_rating ? portfolio.avg_rating.toFixed(1) : '—'}
            </p>
            <p className="text-xs text-gray-500 mt-1">from beneficiaries</p>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-purple-600 mb-1">
              <SparklesIcon className="w-5 h-5" />
              <span className="text-sm font-medium">Badges Earned</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{myBadges.length}</p>
            <p className="text-xs text-gray-500 mt-1">achievements</p>
          </div>
        </div>

        {/* Pending feedback alert */}
        {pendingFeedback.length > 0 && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-amber-800">⭐ You have {pendingFeedback.length} pending feedback(s) to submit</p>
              <p className="text-sm text-amber-600 mt-0.5">Help volunteers improve by rating their assistance</p>
            </div>
            <Link to="/impact" className="btn-primary text-sm py-1.5 px-4 bg-amber-500 hover:bg-amber-600">
              Give Feedback
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Active Requests I Made */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">My Open Requests</h2>
              <Link to="/requests/new" className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium">
                <PlusCircleIcon className="w-4 h-4" />
                New Request
              </Link>
            </div>
            {loadingReqs ? <LoadingSpinner size="sm" /> : activeRequests.length > 0 ? (
              <div className="space-y-3">
                {activeRequests.slice(0, 3).map(r => (
                  <RequestCard key={r.id} request={r} onClick={() => navigate(`/requests/${r.id}`)} />
                ))}
                {activeRequests.length > 3 && (
                  <Link to="/requests" className="text-sm text-blue-600 hover:underline block text-center py-2">
                    View all {activeRequests.length} requests →
                  </Link>
                )}
              </div>
            ) : (
              <EmptyState
                icon="📋"
                title="No active requests"
                subtitle="Post a help request and our AI will find the right volunteer for you"
                action={
                  <Link to="/requests/new" className="btn-primary text-sm">
                    Post a Request
                  </Link>
                }
              />
            )}
          </div>

          {/* Tasks I'm Volunteering For */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Volunteering Tasks</h2>
              <Link to="/requests" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                Browse requests →
              </Link>
            </div>
            {loadingVol ? <LoadingSpinner size="sm" /> : activeVolunteering.length > 0 ? (
              <div className="space-y-3">
                {activeVolunteering.slice(0, 3).map(r => (
                  <RequestCard key={r.id} request={r} onClick={() => navigate(`/requests/${r.id}`)} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon="🤝"
                title="Not volunteering yet"
                subtitle="Browse open help requests and offer your skills to community members in need"
                action={
                  <Link to="/requests" className="btn-primary text-sm">
                    Browse Requests
                  </Link>
                }
              />
            )}
          </div>
        </div>

        {/* Recent badges */}
        {myBadges.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Badges</h2>
              <Link to="/impact" className="text-sm text-blue-600 font-medium">View all →</Link>
            </div>
            <div className="flex gap-3 flex-wrap">
              {myBadges.slice(0, 5).map(ub => (
                <div key={ub.id} className="bg-white rounded-xl px-4 py-3 border border-gray-100 shadow-sm flex items-center gap-2">
                  <span className="text-2xl">{ub.badge_def.icon}</span>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{ub.badge_def.name}</p>
                    <p className="text-xs text-gray-500">{ub.badge_def.tier}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

