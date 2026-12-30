import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Navbar from '../components/Navbar.jsx'
import {
  UserGroupIcon,
  SparklesIcon,
  TrophyIcon,
  ChartBarIcon,
  ArrowRightIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline'

const features = [
  {
    icon: UserGroupIcon,
    title: 'AI-Powered Matching',
    description: 'Our AI analyzes help requests and intelligently matches them with the most suitable volunteers in your community.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: TrophyIcon,
    title: 'Community Impact Portfolio',
    description: 'Build a verified portfolio of your contributions. Track every person you\'ve helped and earn recognition for your service.',
    color: 'bg-green-50 text-green-600',
  },
  {
    icon: SparklesIcon,
    title: 'Skill Growth Recommendations',
    description: 'AI analyzes community needs and your skill profile to recommend new skills that would maximize your impact.',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    icon: ChartBarIcon,
    title: 'Community Needs Intelligence',
    description: 'Real-time analytics showing where help is most needed, enabling better volunteer deployment.',
    color: 'bg-orange-50 text-orange-600',
  },
]

const steps = [
  'Register and create your skill profile',
  'Submit or browse help requests',
  'AI matches requests to suitable volunteers',
  'Volunteer accepts and helps',
  'Both parties verify task completion',
  'Your impact portfolio gets updated',
]

export default function HomePage() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djZoLTZ2LTZoNnptMC0zMHY2aC02di02aDZ6bTMwIDB2Nmgtdi02aDZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-40" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm font-medium mb-8">
            <SparklesIcon className="w-4 h-4" />
            AI-Powered Community Platform
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
            Connect. Help.
            <br />
            <span className="text-blue-200">Grow Together.</span>
          </h1>
          <p className="text-xl text-blue-100 max-w-2xl mx-auto mb-10">
            TalentBridge AI connects people who need help with skilled volunteers in their community.
            Every contribution builds real-world impact — no tokens, no currency, just genuine community service.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {user ? (
              <Link to="/dashboard" className="inline-flex items-center gap-2 bg-white text-blue-700 font-semibold px-8 py-3 rounded-xl hover:bg-blue-50 transition-colors">
                Go to Dashboard <ArrowRightIcon className="w-5 h-5" />
              </Link>
            ) : (
              <>
                <Link to="/register" className="inline-flex items-center gap-2 bg-white text-blue-700 font-semibold px-8 py-3 rounded-xl hover:bg-blue-50 transition-colors">
                  Get Started Free <ArrowRightIcon className="w-5 h-5" />
                </Link>
                <Link to="/analytics" className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white font-semibold px-8 py-3 rounded-xl hover:bg-white/20 transition-colors border border-white/20">
                  View Community Needs
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">Built for Community Impact</h2>
            <p className="text-gray-500 mt-3 max-w-xl mx-auto">
              Every feature is designed around genuine service, skill development, and community recognition.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((f) => (
              <div key={f.title} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${f.color}`}>
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">How It Works</h2>
          </div>
          <div className="space-y-4">
            {steps.map((step, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 font-bold text-sm">
                  {i + 1}
                </div>
                <div className="flex-1 pt-1">
                  <p className="text-gray-700 font-medium">{step}</p>
                </div>
                <CheckCircleIcon className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              </div>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link to="/register" className="btn-primary py-3 px-10 text-base inline-flex items-center gap-2">
              Join the Community <ArrowRightIcon className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
              <UserGroupIcon className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white">TalentBridge AI</span>
          </div>
          <p className="text-sm">© {new Date().getFullYear()} TalentBridge AI. Community Impact Edition.</p>
          <p className="text-xs mt-2 text-gray-600">No tokens. No credits. Just genuine community service.</p>
        </div>
      </footer>
    </div>
  )
}

