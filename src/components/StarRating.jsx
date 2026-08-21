export default function StarRating({ value, onChange, readOnly = false }) {
  const stars = [1, 2, 3, 4, 5]
  return (
    <div className="flex gap-1">
      {stars.map(n => (
        <span
          key={n}
          onClick={() => !readOnly && onChange && onChange(n)}
          className={`text-xl ${readOnly ? '' : 'cursor-pointer'} ${n <= value ? 'text-yellow-400' : 'text-gray-300'}`}
        >
          ★
        </span>
      ))}
    </div>
  )
}