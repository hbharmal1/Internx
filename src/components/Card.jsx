export default function Card({ children, className = '', hover = false, padding = 'p-5' }) {
  return (
    <div
      className={`bg-white border border-border rounded-2xl shadow-card 
        ${hover ? 'hover:shadow-card-hover transition-shadow' : ''} 
        ${padding} ${className}`}
    >
      {children}
    </div>
  )
}