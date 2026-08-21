import { supabase } from './supabase'

export async function submitReview(internshipId, studentId, source, rating, comments) {
  const { error } = await supabase.from('evaluations').insert({
    internship_id: internshipId,
    student_id: studentId,
    source,
    scores: { rating },
    comments
  })
  if (error) throw error
}

export async function getStudentReviews(studentId) {
  const { data } = await supabase
    .from('evaluations')
    .select('*, internships(title)')
    .eq('student_id', studentId)
    .eq('source', 'company')
  return data || []
}

export async function getCompanyReviewsForInternship(internshipId, studentId) {
  const { data } = await supabase
    .from('evaluations')
    .select('*')
    .eq('internship_id', internshipId)
    .eq('student_id', studentId)
    .eq('source', 'student')
  return data || []
}

export function averageRating(reviews) {
  if (!reviews.length) return 0
  const sum = reviews.reduce((a, r) => a + (r.scores?.rating || 0), 0)
  return (sum / reviews.length).toFixed(1)
}