import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { checkEligibility } from '../lib/eligibility'

export default function StudentDashboard() {
  const [student, setStudent] = useState(null)
  const [internships, setInternships] = useState([])

  useEffect(() => { load() }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data: s } = await supabase.from('students').select('*').eq('user_id', user.id).single()
    setStudent(s)
    const { data: i } = await supabase.from('internships').select('*')
    setInternships(i || [])
  }

  async function apply(internshipId) {
    await supabase.from('applications').insert({ student_id: student.id, internship_id: internshipId })
    alert('Applied!')
  }

  if (!student) return <div className="p-8">Loading...</div>

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Student Dashboard</h1>
      <div className="bg-white p-4 rounded shadow mb-6">
        <p>CGPA: {student.cgpa} · Branch: {student.branch} · Backlogs: {student.backlogs}</p>
      </div>
      <h2 className="text-xl font-semibold mb-2">Available Internships</h2>
      <div className="grid gap-4">
        {internships.map(i => {
          const result = checkEligibility(student, i)
          return (
            <div key={i.id} className="bg-white p-4 rounded shadow flex justify-between items-center">
              <div>
                <p className="font-bold">{i.title}</p>
                <p className={result.eligible ? 'text-green-600' : 'text-red-600'}>
                  {result.eligible ? '🟢 Eligible' : '🔴 Not Eligible'} — {result.reason}
                </p>
              </div>
              <button disabled={!result.eligible} onClick={() => apply(i.id)}
                className="bg-blue-600 disabled:bg-slate-300 text-white px-4 py-2 rounded">
                Apply
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}