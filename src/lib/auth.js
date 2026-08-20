import { supabase } from './supabase'

export async function signUp(email, password, role, name) {
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error
  await supabase.from('users').insert({ id: data.user.id, email, role, name })
  if (role === 'student') await supabase.from('students').insert({ user_id: data.user.id, branch: '', cgpa: 0, backlogs: 0 })
  if (role === 'company') await supabase.from('companies').insert({ user_id: data.user.id, name, industry: '' })
  if (role === 'mentor') await supabase.from('mentors').insert({ user_id: data.user.id, department: '' })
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