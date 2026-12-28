import clsx from 'clsx'

const tierColors = {
  bronze: 'badge-bronze',
  silver: 'badge-silver',
  gold: 'badge-gold',
  platinum: 'badge-platinum',
}

export default function BadgeCard({ badge, earned = false, awardedAt = null }) {
  const def = badge.badge_def || badge
  const tier = def.tier?.toLowerCase()

  return (
    <div className={clsx(
      'relative rounded-xl p-4 border-2 flex flex-col items-center text-center gap-2 transition-all',
      earned
        ? clsx('shadow-md', tierColors[tier] || 'bg-gray-100')
        : 'bg-gray-50 border-gray-200 opacity-50 grayscale'
    )}>
      {!earned && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/60 rounded-xl">
          <span className="text-gray-400 text-xs font-medium">🔒 Locked</span>
        </div>
      )}
      <span className="text-3xl">{def.icon}</span>
      <div>
        <p className="font-semibold text-sm">{def.name}</p>
        <p className="text-xs mt-0.5 opacity-80">{def.description}</p>
      </div>
      <span className={clsx(
        'text-xs font-medium uppercase tracking-wide px-2 py-0.5 rounded-full',
        tierColors[tier] || 'bg-gray-100 text-gray-600'
      )}>
        {def.tier}
      </span>
      {earned && awardedAt && (
        <p className="text-xs opacity-70">
          Earned {new Date(awardedAt).toLocaleDateString()}
        </p>
      )}
    </div>
  )
}

