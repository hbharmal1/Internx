import { useNavigate } from 'react-router-dom'
import { signOut } from '../lib/auth'
import Button from './Button'

export default function TopBar({ title }) {
  const navigate = useNavigate()

  async function handleLogout() {
    if (!confirm('Are you sure you want to logout?')) return
    await signOut()
    navigate('/')
  }

  return (
    <div className="flex justify-between items-center mb-6 pb-4 border-b border-border">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-white border border-border hover:bg-slate-50 hover:border-border-strong text-slate-600 shadow-soft"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h1>
      </div>
      <Button variant="danger" size="sm" onClick={handleLogout}>
        Logout
      </Button>
    </div>
  )
}