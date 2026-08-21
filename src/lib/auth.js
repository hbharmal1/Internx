import { supabase } from './supabase'

export async function signUp(email, password, role, extra) {
  if ((role === 'student' || role === 'company') && !/^\d{10}$/.test(extra.phone || '')) {
    throw new Error('Phone number must be exactly 10 digits')
  }
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error

  await supabase.from('users').insert({
    id: data.user.id, email, role, name: extra.name, phone: extra.phone || null
  })

  if (role === 'student') {
    await supabase.from('students').insert({
      user_id: data.user.id, branch: '', cgpa: 0, backlogs: 0,
      city: extra.city, state: extra.state
    })
  }
  if (role === 'company') {
    await supabase.from('companies').insert({
      user_id: data.user.id, name: extra.name, industry: extra.industry || '',
      city: extra.city, state: extra.state
    })
  }
  if (role === 'mentor') {
    await supabase.from('mentors').insert({ user_id: data.user.id, department: extra.department || '' })
  }
  return data
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  const { data: userRow } = await supabase.from('users').select('*').eq('id', data.user.id).single()
  return userRow
}

export async function signOut() {
  await supabase.auth.signOut()
}

export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin
  })
  if (error) throw error
}