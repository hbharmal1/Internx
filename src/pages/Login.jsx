import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signIn, signUp } from '../lib/auth'

export default function Login() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const [name, setName] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      let user
      if (mode === 'signup') {
        await signUp(email, password, role, name)
        user = { role }
      } else {
        user = await signIn(email, password)
      }
      navigate('/' + user.role)
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow w-96">
        <h1 className="text-2xl font-bold mb-4">InternX</h1>
        <div className="flex gap-2 mb-4">
          <button type="button" onClick={() => setMode('login')} className={`px-3 py-1 rounded ${mode==='login'?'bg-blue-600 text-white':'bg-slate-200'}`}>Login</button>
          <button type="button" onClick={() => setMode('signup')} className={`px-3 py-1 rounded ${mode==='signup'?'bg-blue-600 text-white':'bg-slate-200'}`}>Sign Up</button>
        </div>
        {mode === 'signup' && (
          <>
            <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} className="w-full border p-2 rounded mb-2" />
            <select value={role} onChange={e=>setRole(e.target.value)} className="w-full border p-2 rounded mb-2">
              <option value="student">Student</option>
              <option value="company">Company</option>
              <option value="mentor">Mentor</option>
              <option value="tp">T&P</option>
            </select>
          </>
        )}
        <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full border p-2 rounded mb-2" />
        <input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full border p-2 rounded mb-4" />
        <button className="w-full bg-blue-600 text-white py-2 rounded">{mode === 'login' ? 'Login' : 'Create Account'}</button>
      </form>
    </div>
  )
}