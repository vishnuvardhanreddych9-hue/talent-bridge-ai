export default function LoadingSpinner({ size = 'md', text = null }) {
  const sizes = { sm: 'h-6 w-6', md: 'h-10 w-10', lg: 'h-16 w-16' }
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className={`animate-spin rounded-full ${sizes[size]} border-b-2 border-blue-600`} />
      {text && <p className="text-sm text-gray-500">{text}</p>}
    </div>
  )
}

