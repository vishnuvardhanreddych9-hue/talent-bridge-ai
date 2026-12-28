import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext.jsx'
import Navbar from '../components/Navbar.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { usersAPI, skillsAPI } from '../api/index.js'
import toast from 'react-hot-toast'
import { PlusIcon, XMarkIcon, PencilIcon, CheckIcon } from '@heroicons/react/24/outline'

export default function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const qc = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    bio: user?.bio || '',
    location: user?.location || '',
  })
  const [showAddSkill, setShowAddSkill] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('')

  const { data: allSkills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: () => skillsAPI.list().then(r => r.data),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => skillsAPI.categories().then(r => r.data.categories),
  })

  const updateMutation = useMutation({
    mutationFn: (data) => usersAPI.updateMe(data),
    onSuccess: async () => {
      await refreshUser()
      qc.invalidateQueries(['my-requests'])
      toast.success('Profile updated!')
      setEditing(false)
    },
    onError: () => toast.error('Failed to update profile'),
  })

  const addSkillMutation = useMutation({
    mutationFn: (skillId) => usersAPI.addSkill(skillId),
    onSuccess: () => { refreshUser(); toast.success('Skill added!') },
  })

  const removeSkillMutation = useMutation({
    mutationFn: (skillId) => usersAPI.removeSkill(skillId),
    onSuccess: () => { refreshUser(); toast.success('Skill removed') },
  })

  const userSkillIds = new Set(user?.skills?.map(s => s.id) || [])
  const filteredSkills = allSkills.filter(s =>
    !userSkillIds.has(s.id) && (!selectedCategory || s.category === selectedCategory)
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          <button
            onClick={() => setEditing(!editing)}
            className="btn-secondary flex items-center gap-1.5 text-sm"
          >
            {editing ? <><CheckIcon className="w-4 h-4" /> Done Editing</> : <><PencilIcon className="w-4 h-4" /> Edit Profile</>}
          </button>
        </div>

        {/* Profile Card */}
        <div className="card mb-6">
          <div className="flex items-start gap-5">
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-2xl font-bold text-blue-600 flex-shrink-0">
              {user?.full_name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1">
              {editing ? (
                <div className="space-y-3">
                  <input
                    className="input-field font-semibold"
                    value={form.full_name}
                    onChange={e => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Full Name"
                  />
                  <input
                    className="input-field"
                    value={form.location}
                    onChange={e => setForm({ ...form, location: e.target.value })}
                    placeholder="Location"
                  />
                  <textarea
                    className="input-field resize-none"
                    rows={3}
                    value={form.bio}
                    onChange={e => setForm({ ...form, bio: e.target.value })}
                    placeholder="Tell the community about yourself..."
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateMutation.mutate(form)}
                      disabled={updateMutation.isPending}
                      className="btn-primary text-sm py-1.5"
                    >
                      {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button onClick={() => setEditing(false)} className="btn-secondary text-sm py-1.5">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-xl font-bold text-gray-900">{user?.full_name}</h2>
                  <p className="text-gray-500 text-sm">{user?.email}</p>
                  {user?.location && <p className="text-sm text-gray-600 mt-1">📍 {user.location}</p>}
                  {user?.bio && <p className="text-gray-600 text-sm mt-2">{user.bio}</p>}
                  <p className="text-xs text-gray-400 mt-2">
                    Member since {new Date(user?.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* My Skills */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">My Skills</h2>
            <button
              onClick={() => setShowAddSkill(!showAddSkill)}
              className="flex items-center gap-1 text-sm text-blue-600 font-medium hover:text-blue-700"
            >
              <PlusIcon className="w-4 h-4" />
              Add Skill
            </button>
          </div>

          {user?.skills?.length > 0 ? (
            <div className="flex flex-wrap gap-2 mb-4">
              {user.skills.map(skill => (
                <div
                  key={skill.id}
                  className="flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-full px-3 py-1 text-sm font-medium"
                >
                  {skill.name}
                  <button
                    onClick={() => removeSkillMutation.mutate(skill.id)}
                    className="hover:text-red-500 transition-colors ml-1"
                  >
                    <XMarkIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm mb-4">
              No skills added yet. Add skills to start volunteering and helping others.
            </p>
          )}

          {/* Add skill panel */}
          {showAddSkill && (
            <div className="border-t border-gray-100 pt-4">
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Category</label>
                <select
                  className="input-field"
                  value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                {filteredSkills.map(skill => (
                  <button
                    key={skill.id}
                    onClick={() => addSkillMutation.mutate(skill.id)}
                    disabled={addSkillMutation.isPending}
                    className="text-left px-3 py-2 rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 text-sm text-gray-700 hover:text-blue-700 transition-colors"
                  >
                    <p className="font-medium">{skill.name}</p>
                    <p className="text-xs text-gray-400">{skill.category}</p>
                  </button>
                ))}
                {filteredSkills.length === 0 && (
                  <p className="col-span-full text-sm text-gray-500 text-center py-4">
                    All available skills in this category are already in your profile.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

