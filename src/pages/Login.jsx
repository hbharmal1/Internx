import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signIn, signUp, resetPassword } from '../lib/auth'
import Button from '../components/Button'

const roles = [
  { value: 'student', label: 'Student', icon: '🎓' },
  { value: 'company', label: 'Company', icon: '🏢' },
  { value: 'mentor', label: 'Mentor', icon: '🧑‍🏫' },
  { value: 'tp', label: 'T&P Cell', icon: '📋' },
]

function Input(props) {
  return (
    <input
      {...props}
      className={`w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-white
        placeholder:text-slate-400 focus:border-primary-400 outline-none ${props.className || ''}`}
    />
  )
}

export default function Login() {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [industry, setIndustry] = useState('')
  const [department, setDepartment] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      let user
      if (mode === 'signup') {
        await signUp(email, password, role, { name, phone, city, state, industry, department })
        user = { role }
      } else {
        user = await signIn(email, password)
        if (user.role !== role) {
          alert(`This account is registered as "${user.role}", not "${role}". Please select the correct role.`)
          setLoading(false)
          return
        }
      }
      navigate('/' + user.role)
    } catch (err) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotPassword() {
    if (!email) {
      alert('Please enter your email above first, then click Forgot Password.')
      return
    }
    try {
      await resetPassword(email)
      alert('Password reset link sent to your email!')
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="min-h-screen flex bg-surface-muted">
      {/* Hero panel — hidden on small screens */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-primary-700 via-primary-600 to-secondary-600 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-secondary-300 blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div className="text-2xl font-bold tracking-tight">InternX</div>
          <div className="max-w-md">
            <h1 className="text-4xl font-extrabold leading-tight mb-4">
              Internships, made effortless.
            </h1>
            <p className="text-primary-100 text-base leading-relaxed">
              One platform for students, companies, mentors and T&P cells — track eligibility,
              applications, weekly progress and verified certificates in one place.
            </p>
          </div>
          <div className="flex gap-6 text-sm text-primary-100">
            <div><span className="font-bold text-white text-lg block">4</span>roles supported</div>
            <div><span className="font-bold text-white text-lg block">100%</span>verified certs</div>
            <div><span className="font-bold text-white text-lg block">Real-time</span>tracking</div>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <form onSubmit={handleSubmit} className="w-full max-w-sm animate-fade-in">
          <div className="lg:hidden text-2xl font-bold text-primary-700 mb-1">InternX</div>
          <h2 className="text-2xl font-bold text-slate-900 mb-1">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {mode === 'login' ? 'Log in to continue to your dashboard.' : 'Sign up to get started with InternX.'}
          </p>

          {/* Mode toggle */}
          <div className="flex bg-slate-100 rounded-xl p-1 mb-5">
            {['login', 'signup'].map(m => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                  mode === m ? 'bg-white text-primary-700 shadow-soft' : 'text-slate-500'
                }`}
              >
                {m === 'login' ? 'Login' : 'Sign Up'}
              </button>
            ))}
          </div>

          {/* Role selector */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            {roles.map(r => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs font-medium ${
                  role === r.value
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-border text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="text-lg leading-none">{r.icon}</span>
                {r.label}
              </button>
            ))}
          </div>

          {mode === 'signup' && (
            <div className="space-y-3 mb-3 animate-fade-in">
              <Input
                placeholder={role === 'company' ? 'Company Name' : 'Name'}
                value={name}
                onChange={e => setName(e.target.value)}
              />

              {(role === 'student' || role === 'company') && (
                <>
                  <Input
                    placeholder="Phone (10 digits)"
                    value={phone}
                    maxLength={10}
                    onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                  />
                  <div className="flex gap-3">
                    <Input placeholder="City" value={city} onChange={e => setCity(e.target.value)} />
                    <Input placeholder="State" value={state} onChange={e => setState(e.target.value)} />
                  </div>
                </>
              )}

              {role === 'company' && (
                <Input placeholder="Industry" value={industry} onChange={e => setIndustry(e.target.value)} />
              )}

              {role === 'mentor' && (
                <Input placeholder="Department" value={department} onChange={e => setDepartment(e.target.value)} />
              )}
            </div>
          )}

          <div className="space-y-3 mb-2">
            <Input placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
            <Input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          </div>

          {mode === 'login' ? (
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-sm text-primary-600 hover:text-primary-700 mb-5 block"
            >
              Forgot password?
            </button>
          ) : (
            <div className="mb-5" />
          )}

          <Button type="submit" size="lg" className="w-full" loading={loading}>
            {mode === 'login' ? 'Login' : 'Create Account'}
          </Button>

          <p className="text-xs text-slate-400 text-center mt-6">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="text-primary-600 font-medium hover:underline"
            >
              {mode === 'login' ? 'Sign up' : 'Log in'}
            </button>
          </p>
        </form>
      </div>
    </div>
  )
}