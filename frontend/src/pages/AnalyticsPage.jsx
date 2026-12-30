import { useQuery } from '@tanstack/react-query'
import Navbar from '../components/Navbar.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { analyticsAPI } from '../api/index.js'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#84cc16']

function StatBox({ label, value, sub, color = 'text-blue-600' }) {
  return (
    <div className="stat-card text-center">
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      <p className="text-sm font-medium text-gray-700 mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

export default function AnalyticsPage() {
  const { data: analytics, isLoading, error } = useQuery({
    queryKey: ['community-analytics'],
    queryFn: () => analyticsAPI.community().then(r => r.data),
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Community Needs Dashboard</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Real-time analytics from the TalentBridge AI database — no fabricated numbers
          </p>
        </div>

        {isLoading ? (
          <LoadingSpinner text="Loading community data..." />
        ) : error ? (
          <EmptyState icon="⚠️" title="Could not load analytics" subtitle="Make sure the backend server is running" />
        ) : !analytics ? null : (
          <>
            {/* Top Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              <StatBox label="Total Requests" value={analytics.total_requests} color="text-gray-800" />
              <StatBox label="Open Requests" value={analytics.open_requests} color="text-green-600" sub="awaiting volunteers" />
              <StatBox label="Completed" value={analytics.completed_requests} color="text-blue-600" sub="tasks fulfilled" />
              <StatBox label="Volunteers" value={analytics.total_volunteers} color="text-purple-600" sub="with skills" />
              <StatBox label="Contributions" value={analytics.total_contributions} color="text-orange-600" sub="verified" />
            </div>

            {/* Trending & Underserved */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="card">
                <h2 className="font-semibold text-gray-900 mb-3">🔥 Trending Skills</h2>
                {analytics.trending_skills.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {analytics.trending_skills.map((s, i) => (
                      <div key={s} className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-xs font-bold">
                          {i + 1}
                        </span>
                        <span className="text-sm font-medium text-gray-800">{s}</span>
                        <span className="ml-auto text-xs text-orange-600 font-medium">High demand</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No open requests yet — post one to generate trends</p>
                )}
              </div>

              <div className="card">
                <h2 className="font-semibold text-gray-900 mb-3">🚨 Underserved Skills</h2>
                <p className="text-xs text-gray-500 mb-3">High demand with few available volunteers</p>
                {analytics.underserved_skills.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {analytics.underserved_skills.map((s) => (
                      <div key={s} className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                        <span className="text-sm font-medium text-gray-800">{s}</span>
                        <span className="ml-auto text-xs text-red-600 font-medium bg-red-50 px-2 py-0.5 rounded-full">
                          Volunteers needed
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Great news — no critical skill gaps detected right now!</p>
                )}
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

              {/* Skill demand bar chart */}
              {analytics.skill_demands.length > 0 && (
                <div className="card">
                  <h2 className="font-semibold text-gray-900 mb-1">Most Requested Skills</h2>
                  <p className="text-xs text-gray-500 mb-4">Total help requests per skill</p>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={analytics.skill_demands.slice(0, 8)} margin={{ left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis
                        dataKey="skill_name"
                        tick={{ fontSize: 11 }}
                        angle={-30}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip
                        formatter={(val, name) => [val, name === 'total_requests' ? 'Total' : 'Open']}
                        contentStyle={{ borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="total_requests" fill="#3b82f6" radius={[4, 4, 0, 0]} name="total_requests" />
                      <Bar dataKey="open_requests" fill="#22c55e" radius={[4, 4, 0, 0]} name="open_requests" />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="flex gap-4 justify-center mt-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" /> Total requests</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-green-500 inline-block" /> Open requests</span>
                  </div>
                </div>
              )}

              {/* Category pie chart */}
              {analytics.category_distribution.length > 0 && (
                <div className="card">
                  <h2 className="font-semibold text-gray-900 mb-1">Requests by Category</h2>
                  <p className="text-xs text-gray-500 mb-4">Distribution of all help requests</p>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={analytics.category_distribution}
                        dataKey="request_count"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ category, percentage }) => `${category} ${percentage}%`}
                        labelLine={false}
                      >
                        {analytics.category_distribution.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [val, 'Requests']}
                        contentStyle={{ borderRadius: 8, fontSize: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Skill gap table */}
            {analytics.skill_demands.length > 0 && (
              <div className="card">
                <h2 className="font-semibold text-gray-900 mb-1">Skill Gap Analysis</h2>
                <p className="text-xs text-gray-500 mb-4">
                  Gap Score = Open requests ÷ Available volunteers. Higher = more urgent need for volunteers.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                        <th className="pb-2 pr-4 font-medium">Skill</th>
                        <th className="pb-2 pr-4 font-medium">Category</th>
                        <th className="pb-2 pr-4 font-medium text-right">Total Requests</th>
                        <th className="pb-2 pr-4 font-medium text-right">Open</th>
                        <th className="pb-2 pr-4 font-medium text-right">Volunteers</th>
                        <th className="pb-2 font-medium text-right">Gap Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {analytics.skill_demands.map(row => (
                        <tr key={row.skill_name} className="hover:bg-gray-50">
                          <td className="py-2 pr-4 font-medium text-gray-800">{row.skill_name}</td>
                          <td className="py-2 pr-4 text-gray-500">{row.category}</td>
                          <td className="py-2 pr-4 text-right">{row.total_requests}</td>
                          <td className="py-2 pr-4 text-right">
                            <span className={row.open_requests > 0 ? 'text-green-600 font-medium' : 'text-gray-400'}>
                              {row.open_requests}
                            </span>
                          </td>
                          <td className="py-2 pr-4 text-right">{row.volunteer_count}</td>
                          <td className="py-2 text-right">
                            <span className={`font-semibold ${row.gap_score > 2 ? 'text-red-600' :
                              row.gap_score > 1 ? 'text-orange-500' : 'text-green-600'
                              }`}>
                              {row.gap_score.toFixed(2)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {analytics.total_requests === 0 && (
              <EmptyState
                icon="📊"
                title="No community data yet"
                subtitle="Analytics will populate as users post help requests and volunteers complete tasks. All data shown here comes directly from the database."
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}

