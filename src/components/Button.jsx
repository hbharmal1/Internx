const variants = {
  primary: 'bg-primary-600 hover:bg-primary-700 text-white shadow-soft disabled:bg-slate-300',
  secondary: 'bg-white hover:bg-slate-50 text-slate-700 border border-border-strong disabled:text-slate-400 disabled:bg-slate-50',
  danger: 'bg-danger-600 hover:bg-danger-700 text-white shadow-soft disabled:bg-slate-300',
  ghost: 'bg-transparent hover:bg-slate-100 text-slate-600 disabled:text-slate-300',
  success: 'bg-success-600 hover:bg-success-700 text-white shadow-soft disabled:bg-slate-300',
}

const sizes = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-4 py-2 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-xl',
}

export default function Button({
  children, variant = 'primary', size = 'md', className = '',
  loading = false, disabled = false, ...props
}) {
  return (
    <button
      disabled={disabled || loading}
      className={`font-medium inline-flex items-center justify-center gap-2 
        active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100
        ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  )
}