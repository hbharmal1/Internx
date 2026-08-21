export function SkeletonCard() {
  return (
    <div className="bg-white border border-border rounded-2xl p-5 space-y-3">
      <div className="skeleton h-4 w-1/3" />
      <div className="skeleton h-3 w-1/2" />
      <div className="skeleton h-3 w-2/3" />
    </div>
  )
}

export function SkeletonList({ count = 3 }) {
  return (
    <div className="grid gap-4">
      {Array.from({ length: count }).map((_, i) => <SkeletonCard key={i} />)}
    </div>
  )
}