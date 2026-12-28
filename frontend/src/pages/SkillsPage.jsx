import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import Navbar from '../components/Navbar.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { skillsAPI, usersAPI } from '../api/index.js'
import { useAuth } from '../context/AuthContext.jsx'
import toast from 'react-hot-toast'
import { PlusIcon, CheckIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'

export default function SkillsPage() {
  const { user, refreshUser } = useAuth()
  const [selectedCategory, setSelectedCategory] = useState('')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [newSkill, setNewSkill] = useState({ name: '', category: '', description: '' })

  const { data: skills = [], isLoading, refetch } = useQuery({
    queryKey: ['skills', selectedCategory],
    queryFn: () => skillsAPI.list(selectedCategory || undefined).then(r => r.data),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillsAPI.categories().then(r => r.data.categories),
  })

  const userSkillIds = new Set(user?.skills?.map(s => s.id) || [])

  const addSkillMutation = useMutation({
    mutationFn: (skillId) => usersAPI.addSkill(skillId),
    onSuccess: () => { refreshUser(); toast.success('Skill added to your profile!') },
    onError: (err) => toast.error(err.response?.data?.detail || 'Could not add skill'),
  })

  const removeSkillMutation = useMutation({
    mutationFn: (skillId) => usersAPI.removeSkill(skillId),
    onSuccess: () => { refreshUser(); toast.success('Skill removed') },
  })

  const createSkillMutation = useMutation({
    mutationFn: (data) => skillsAPI.create(data),
    onSuccess: (res) => {
      toast.success(`Skill "${res.data.name}" created!`)
      refetch()
      addSkillMutation.mutate(res.data.id)
      setShowCreate(false)
      setNewSkill({ name: '', category: '', description: '' })
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Could not create skill'),
  })

  const filtered = skills.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase())
  )

  // Group by category
  const grouped = filtered.reduce((acc, s) => {
    if (!acc[s.category]) acc[s.category] = []
    acc[s.category].push(s)
    return acc
  }, {})

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Skill Directory</h1>
            <p className="text-gray-500 text-sm mt-1">
              You have <strong>{user?.skills?.length || 0}</strong> skill{user?.skills?.length !== 1 ? 's' : ''} in your profile
            </p>
          </div>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="btn-secondary flex items-center gap-1.5 text-sm"
          >
            <PlusIcon className="w-4 h-4" />
            Add Custom Skill
          </button>
        </div>

        {/* Create custom skill */}
        {showCreate && (
          <div className="card mb-6 border-2 border-blue-100">
            <h3 className="font-semibold text-gray-900 mb-4">Create a New Skill</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Skill Name *</label>
                <input
                  className="input-field"
                  placeholder="e.g., 3D Printing"
                  value={newSkill.name}
                  onChange={e => setNewSkill({ ...newSkill, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <select
                  className="input-field"
                  value={newSkill.category}
                  onChange={e => setNewSkill({ ...newSkill, category: e.target.value })}
                >
                  <option value="">Select category</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                className="input-field"
                placeholder="Brief description of this skill"
                value={newSkill.description}
                onChange={e => setNewSkill({ ...newSkill, description: e.target.value })}
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => createSkillMutation.mutate(newSkill)}
                disabled={!newSkill.name || !newSkill.category || createSkillMutation.isPending}
                className="btn-primary text-sm"
              >
                {createSkillMutation.isPending ? 'Creating...' : 'Create & Add to Profile'}
              </button>
              <button onClick={() => setShowCreate(false)} className="btn-secondary text-sm">Cancel</button>
            </div>
          </div>
        )}

        {/* My skills summary */}
        {user?.skills?.length > 0 && (
          <div className="card mb-6">
            <h2 className="font-semibold text-gray-900 mb-3">My Skills</h2>
            <div className="flex flex-wrap gap-2">
              {user.skills.map(s => (
                <span
                  key={s.id}
                  className="flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full px-3 py-1 text-sm font-medium"
                >
                  <CheckIcon className="w-3.5 h-3.5" />
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="input-field pl-9"
              placeholder="Search skills..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="input-field w-44"
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Skill grid */}
        {isLoading ? (
          <LoadingSpinner text="Loading skills..." />
        ) : filtered.length === 0 ? (
          <EmptyState icon="🎯" title="No skills found" subtitle="Try a different search or category filter" />
        ) : (
          Object.entries(grouped).map(([category, categorySkills]) => (
            <div key={category} className="mb-8">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                {category} ({categorySkills.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {categorySkills.map(skill => {
                  const hasSkill = userSkillIds.has(skill.id)
                  return (
                    <div
                      key={skill.id}
                      className={`rounded-xl border p-4 flex items-start justify-between gap-3 transition-all ${
                        hasSkill
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-white border-gray-100 hover:border-gray-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium text-sm ${hasSkill ? 'text-blue-800' : 'text-gray-800'}`}>
                          {skill.name}
                        </p>
                        {skill.description && (
                          <p className="text-xs text-gray-500 mt-0.5 truncate">{skill.description}</p>
                        )}
                      </div>
                      <button
                        onClick={() => hasSkill
                          ? removeSkillMutation.mutate(skill.id)
                          : addSkillMutation.mutate(skill.id)
                        }
                        className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                          hasSkill
                            ? 'bg-blue-600 text-white hover:bg-red-500'
                            : 'bg-gray-100 text-gray-500 hover:bg-blue-600 hover:text-white'
                        }`}
                        title={hasSkill ? 'Remove from profile' : 'Add to profile'}
                      >
                        {hasSkill ? <CheckIcon className="w-4 h-4" /> : <PlusIcon className="w-4 h-4" />}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

