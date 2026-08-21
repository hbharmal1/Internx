// src/lib/certificates.js
import { supabase } from './supabase'

export async function generateCertificate(studentId, internshipId) {
  const code = `IX26-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
  const { data, error } = await supabase.from('verifications').insert({
    student_id: studentId,
    internship_id: internshipId,
    verification_code: code
  }).select().single()
  if (error) throw error
  await supabase.from('applications')
    .update({ status: 'completed' })
    .eq('student_id', studentId)
    .eq('internship_id', internshipId)
  return data
}

export async function getCertificateForApplication(studentId, internshipId) {
  const { data } = await supabase
    .from('verifications')
    .select('*')
    .eq('student_id', studentId)
    .eq('internship_id', internshipId)
    .order('issued_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data
}