import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Navbar from '../components/Navbar.jsx'
import BadgeCard from '../components/BadgeCard.jsx'
import EmptyState from '../components/EmptyState.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { contributionsAPI, badgesAPI, recommendationsAPI } from '../api/index.js'
import { useAuth } from '../context/AuthContext.jsx'
import toast from 'react-hot-toast'
import { StarIcon, TrophyIcon, SparklesIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'

function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0)
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(n)}
          className="transition-transform hover:scale-110"
        >
          {(hovered || value) >= n
            ? <StarSolid className="w-7 h-7 text-yellow-400" />
            : <StarIcon className="w-7 h-7 text-gray-300" />
          }
        </button>
      ))}
    </div>
  )
}

function FeedbackModal({ contribution, onClose, onSubmit }) {
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
        <h3 className="text-lg font-bold text-gray-900 mb-1">Rate this Volunteer</h3>
        <p className="text-sm text-gray-500 mb-5">Your feedback helps improve community service quality</p>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Rating *</label>
          <StarRating value={rating} onChange={setRating} />
        </div>
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">Your Feedback (optional)</label>
          <textarea
            className="input-field resize-none"
            rows={3}
            placeholder="How did the volunteer help you?"
            value={text}
            onChange={e => setText(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => onSubmit(contribution.id, { rating, text })}
            disabled={!rating}
            className="btn-primary flex-1"
          >
            Submit Feedback
          </button>
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
        </div>
      </div>
    </div>
  )
}

export default function ImpactPage() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const [feedbackTarget, setFeedbackTarget] = useState(null)
  const [activeTab, setActiveTab] = useState('portfolio')

  const { data: portfolio, isLoading: loadingPortfolio } = useQuery({
    queryKey: ['portfolio'],
    queryFn: () => contributionsAPI.portfolio().then(r => r.data),
  })

  const { data: pendingFeedback = [] } = useQuery({
    queryKey: ['pending-feedback'],
    queryFn: () => contributionsAPI.pendingFeedback().then(r => r.data),
  })

  const { data: myBadges = [], isLoading: loadingBadges } = useQuery({
    queryKey: ['my-badges'],
    queryFn: () => badgesAPI.mine().then(r => r.data),
  })

  const { data: allBadgeDefs = [] } = useQuery({
    queryKey: ['badge-defs'],
    queryFn: () => badgesAPI.definitions().then(r => r.data),
  })

  const { data: recommendations = [], isLoading: loadingRecs, refetch: refetchRecs } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => recommendationsAPI.get().then(r => r.data),
  })

  const feedbackMutation = useMutation({
    mutationFn: ({ id, data }) => contributionsAPI.submitFeedback(id, data),
    onSuccess: () => {
      toast.success('Feedback submitted! Thank you 🙏')
      setFeedbackTarget(null)
      qc.invalidateQueries(['pending-feedback'])
      qc.invalidateQueries(['portfolio'])
    },
    onError: () => toast.error('Failed to submit feedback'),
  })

  const earnedBadgeIds = new Set(myBadges.map(ub => ub.badge_def.id))

  const tabs = [
    { id: 'portfolio', label: '📊 My Impact', },
    { id: 'badges', label: '🏅 Achievements' },
    { id: 'recommendations', label: '💡 Skill Growth' },
    { id: 'feedback', label: `⭐ Pending Feedback${pendingFeedback.length > 0 ? ` (${pendingFeedback.length})` : ''}` },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {feedbackTarget && (
        <FeedbackModal
          contribution={feedbackTarget}
          onClose={() => setFeedbackTarget(null)}
          onSubmit={(id, data) => feedbackMutation.mutate({ id, data })}
        />
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Community Impact Portfolio</h1>
          <p className="text-gray-500 mt-1">Your verified contributions and achievements</p>
        </div>

        {/* Impact Stat Row */}
        {portfolio && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Tasks Completed', value: portfolio.total_tasks_completed, icon: '✅', color: 'text-green-600' },
              { label: 'People Helped', value: portfolio.people_assisted, icon: '👥', color: 'text-blue-600' },
              { label: 'Avg Rating', value: portfolio.avg_rating ? `${portfolio.avg_rating}/5` : '—', icon: '⭐', color: 'text-yellow-600' },
              { label: 'Skill Categories', value: portfolio.categories.length, icon: '🎯', color: 'text-purple-600' },
            ].map(stat => (
              <div key={stat.label} className="stat-card text-center">
                <span className="text-3xl">{stat.icon}</span>
                <p className={`text-2xl font-bold mt-2 ${stat.color}`}>{stat.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-white shadow text-gray-900'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'portfolio' && (
          <div>
            {loadingPortfolio ? <LoadingSpinner /> : portfolio?.contributions?.length > 0 ? (
              <div className="space-y-4">
                {portfolio.categories.length > 0 && (
                  <div className="card">
                    <h3 className="font-semibold text-gray-900 mb-3">Skills Contributed</h3>
                    <div className="flex flex-wrap gap-2">
                      {portfolio.categories.map(cat => (
                        <span key={cat} className="bg-blue-50 text-blue-700 border border-blue-200 rounded-full px-3 py-1 text-sm font-medium">
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <h2 className="text-lg font-semibold text-gray-900">Contribution History</h2>
                {portfolio.contributions.map(c => (
                  <div key={c.id} className="card">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <CheckCircleIcon className="w-5 h-5 text-green-500" />
                          <span className="font-medium text-gray-900">
                            {c.skill?.name || 'General Help'}
                          </span>
                          {c.skill?.category && (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                              {c.skill.category}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          Verified: {new Date(c.verified_at).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                        </p>
                        {c.feedback_text && (
                          <p className="text-sm text-gray-600 italic mt-2">"{c.feedback_text}"</p>
                        )}
                      </div>
                      {c.feedback_rating && (
                        <div className="flex items-center gap-1 text-yellow-500 flex-shrink-0">
                          <StarSolid className="w-4 h-4" />
                          <span className="font-semibold text-sm">{c.feedback_rating}/5</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="🌱"
                title="No contributions yet"
                subtitle="Start volunteering and helping community members — your verified contributions will appear here"
              />
            )}
          </div>
        )}

        {activeTab === 'badges' && (
          <div>
            {loadingBadges ? <LoadingSpinner /> : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {allBadgeDefs.map(def => {
                  const earnedBadge = myBadges.find(ub => ub.badge_def.id === def.id)
                  return (
                    <BadgeCard
                      key={def.id}
                      badge={def}
                      earned={earnedBadgeIds.has(def.id)}
                      awardedAt={earnedBadge?.awarded_at}
                    />
                  )
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'recommendations' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Skill Growth Recommendations</h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  Based on your current skills and real community demand — no fabricated suggestions
                </p>
              </div>
              <button
                onClick={() => refetchRecs()}
                className="btn-secondary text-sm flex items-center gap-1"
              >
                <SparklesIcon className="w-4 h-4" />
                Refresh
              </button>
            </div>

            {loadingRecs ? <LoadingSpinner text="Analyzing community data..." /> :
              recommendations.length > 0 ? (
                <div className="space-y-4">
                  {recommendations.map((rec, i) => (
                    <div key={rec.id} className="card hover:shadow-md transition-shadow">
                      <div className="flex items-start gap-4">
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                          {i + 1}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-gray-900">{rec.skill.name}</h3>
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                              {rec.skill.category}
                            </span>
                            <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full ml-auto">
                              Score: {rec.score}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{rec.reason}</p>
                          {rec.skill.description && (
                            <p className="text-xs text-gray-400 mt-1">{rec.skill.description}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
                    💡 <strong>How this works:</strong> These recommendations are generated by analyzing open community help requests, 
                    your current skill set, and your past contributions. The algorithm is transparent — no black box.
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon="🎯"
                  title="No recommendations yet"
                  subtitle="Add more skills to your profile or start volunteering — the AI will recommend growth areas based on real community needs"
                />
              )}
          </div>
        )}

        {activeTab === 'feedback' && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Pending Feedback</h2>
            {pendingFeedback.length > 0 ? (
              <div className="space-y-4">
                {pendingFeedback.map(c => (
                  <div key={c.id} className="card flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-gray-900">
                        Help received: {c.skill?.name || 'General Assistance'}
                      </p>
                      <p className="text-sm text-gray-500 mt-0.5">
                        Completed {new Date(c.verified_at).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => setFeedbackTarget(c)}
                      className="btn-primary text-sm py-1.5 flex-shrink-0 flex items-center gap-1"
                    >
                      <StarIcon className="w-4 h-4" />
                      Rate
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="✅"
                title="All caught up!"
                subtitle="You have no pending feedback to submit. Thanks for being a great community member!"
              />
            )}
          </div>
        )}

      </div>
    </div>
  )
}

