import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import Navbar from '../components/Navbar.jsx'
import { requestsAPI, skillsAPI } from '../api/index.js'
import toast from 'react-hot-toast'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'

export default function NewRequestPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '', description: '', location: '', urgency: 'normal', skill_id: ''
  })

  const { data: skills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: () => skillsAPI.list().then(r => r.data),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillsAPI.categories().then(r => r.data.categories),
  })

  const [selectedCategory, setSelectedCategory] = useState('')

  const mutation = useMutation({
    mutationFn: (data) => requestsAPI.create({
      ...data,
      skill_id: data.skill_id ? parseInt(data.skill_id) : null,
    }),
    onSuccess: (res) => {
      toast.success('Help request posted! AI will find suitable volunteers.')
      navigate(`/requests/${res.data.id}`)
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to post request'),
  })

  const filteredSkills = skills.filter(s => !selectedCategory || s.category === selectedCategory)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Please fill in the title and description')
      return
    }
    mutation.mutate(form)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6"
        >
          <ArrowLeftIcon className="w-4 h-4" /> Back
        </button>

        <div className="card">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Post a Help Request</h1>
          <p className="text-gray-500 text-sm mb-6">
            Describe what you need help with — our AI will analyze your request and match you with suitable volunteers
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Request Title *</label>
              <input
                className="input-field"
                required
                placeholder="e.g., Need help with Python homework"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
              <textarea
                className="input-field resize-none"
                rows={4}
                required
                placeholder="Describe your need in detail. Include context, time constraints, and what kind of help you're looking for..."
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
              />
              <p className="text-xs text-gray-400 mt-1">
                💡 More detail = better AI matching. Describe the problem clearly.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  className="input-field"
                  value={selectedCategory}
                  onChange={e => { setSelectedCategory(e.target.value); setForm({ ...form, skill_id: '' }) }}
                >
                  <option value="">All Categories</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Skill Needed</label>
                <select
                  className="input-field"
                  value={form.skill_id}
                  onChange={e => setForm({ ...form, skill_id: e.target.value })}
                >
                  <option value="">Any / Let AI decide</option>
                  {filteredSkills.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input
                  className="input-field"
                  placeholder="City or neighbourhood"
                  value={form.location}
                  onChange={e => setForm({ ...form, location: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Urgency</label>
                <select
                  className="input-field"
                  value={form.urgency}
                  onChange={e => setForm({ ...form, urgency: e.target.value })}
                >
                  <option value="low">🟢 Low</option>
                  <option value="normal">🔵 Normal</option>
                  <option value="high">🟠 High</option>
                  <option value="urgent">🔴 Urgent</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={mutation.isPending}
                className="btn-primary flex-1 py-3"
              >
                {mutation.isPending ? 'Posting...' : '🚀 Post Help Request'}
              </button>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="btn-secondary px-6"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

