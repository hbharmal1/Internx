import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import TopBar from '../components/TopBar'
import { generateCertificate, getCertificateForApplication } from '../lib/certificates'
import { QRCodeSVG } from 'qrcode.react'

export default function CompanyDashboard() {
  const [company, setCompany] = useState(null)
  const [internships, setInternships] = useState([])
  const [applicants, setApplicants] = useState([])
  const [attendanceStats, setAttendanceStats] = useState({})
  const [progressReports, setProgressReports] = useState([])
  const [commentDraft, setCommentDraft] = useState({})
  const [form, setForm] = useState({ title: '', min_cgpa: 7, branch: '', max_backlogs: 0, city: '', state: '', deadline: '', duration_weeks: '' })
  const [submitting, setSubmitting] = useState(false)
  const [certModal, setCertModal] = useState(null)

  useEffect(() => { load() }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data: c } = await supabase.from('companies').select('*').eq('user_id', user.id).single()
    setCompany(c)
    const { data: i } = await supabase.from('internships').select('*').eq('company_id', c.id)
    setInternships(i || [])
    const { data: apps } = await supabase.from('applications').select('*, students(*), internships(*)')
    setApplicants(apps || [])

    const { data: att } = await supabase.from('attendance').select('*').eq('marked_by', c.id)
    const stats = {}
    ;(att || []).forEach(a => {
      const key = `${a.student_id}_${a.internship_id}`
      if (!stats[key]) stats[key] = { present: 0, total: 0, markedToday: null }
      stats[key].total++
      if (a.status === 'present') stats[key].present++
      if (a.date === new Date().toISOString().slice(0, 10)) stats[key].markedToday = a.status
    })
    setAttendanceStats(stats)

    const studentIds = [...new Set((apps || []).map(a => a.student_id))]
    if (studentIds.length > 0) {
      const { data: reports } = await supabase.from('progress_reports')
        .select('*, students(*)')
        .in('student_id', studentIds)
        .order('week', { ascending: true })
      setProgressReports(reports || [])
    } else {
      setProgressReports([])
    }
  }

  async function postInternship(e) {
    e.preventDefault()
    if (!form.title.trim() || !form.branch.trim()) {
      alert('Please fill in Title and Branch before posting.')
      return
    }
    if (submitting) return
    setSubmitting(true)
    const payload = {
      ...form,
      duration_weeks: form.duration_weeks ? +form.duration_weeks : null
    }
    const { error } = await supabase.from('internships').insert({ ...payload, company_id: company.id })
    setSubmitting(false)
    if (error) {
      alert('Error: ' + error.message)
      return
    }
    setForm({ title: '', min_cgpa: 7, branch: '', max_backlogs: 0, city: '', state: '', deadline: '', duration_weeks: '' })
    load()
  }

  async function shortlist(appId) {
    await supabase.from('applications').update({ status: 'shortlisted' }).eq('id', appId)
    load()
  }

  async function markAttendance(studentId, internshipId, status) {
    const today = new Date().toISOString().slice(0, 10)
    const { error } = await supabase.from('attendance').upsert({
      student_id: studentId,
      internship_id: internshipId,
      date: today,
      status,
      marked_by: company.id
    }, { onConflict: 'student_id,internship_id,date' })
    if (error) { alert('Error: ' + error.message); return }
    load()
  }

  async function reviewReport(reportId, status, comment) {
    const { error } = await supabase.from('progress_reports')
      .update({ status, mentor_comment: comment || null })
      .eq('id', reportId)
    if (error) { alert('Error: ' + error.message); return }
    load()
  }

  async function handleGenerateCertificate(app) {
    if (app.status === 'completed') {
      const existing = await getCertificateForApplication(app.student_id, app.internship_id)
      if (existing) {
        setCertModal({ app, code: existing.verification_code })
        return
      }
    }
    if (!confirm(`Mark ${app.students?.branch} student as completed and generate certificate?`)) return
    try {
      const cert = await generateCertificate(app.student_id, app.internship_id)
      setCertModal({ app, code: cert.verification_code })
      load()
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  if (!company) return <div className="p-8">Loading...</div>

  return (
    <div className="p-8">
      <TopBar title={`Company Dashboard — ${company.name}`} />

      <form onSubmit={postInternship} className="bg-white p-4 rounded shadow mb-6 grid grid-cols-2 gap-2">
        <input placeholder="Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} className="border p-2 rounded" />
        <input placeholder="Branch" value={form.branch} onChange={e=>setForm({...form,branch:e.target.value})} className="border p-2 rounded" />
        <input type="number" placeholder="Min CGPA" value={form.min_cgpa} onChange={e=>setForm({...form,min_cgpa:+e.target.value})} className="border p-2 rounded" />
        <input type="number" placeholder="Max Backlogs" value={form.max_backlogs} onChange={e=>setForm({...form,max_backlogs:+e.target.value})} className="border p-2 rounded" />
        <input placeholder="Internship City" value={form.city} onChange={e=>setForm({...form,city:e.target.value})} className="border p-2 rounded" />
        <input placeholder="Internship State" value={form.state} onChange={e=>setForm({...form,state:e.target.value})} className="border p-2 rounded" />
        <input type="number" min="1" placeholder="Duration (in weeks)" value={form.duration_weeks}
          onChange={e=>setForm({...form,duration_weeks:e.target.value})} className="border p-2 rounded" />
        <div>
          <label className="text-xs text-slate-500 block mb-1">Application Last Date</label>
          <input type="date" value={form.deadline}
            onChange={e=>setForm({...form,deadline:e.target.value})} className="border p-2 rounded w-full" />
        </div>
        <button disabled={submitting} className="col-span-2 bg-blue-600 disabled:bg-slate-300 text-white py-2 rounded">
          {submitting ? 'Posting...' : 'Post Internship'}
        </button>
      </form>

      <h2 className="text-xl font-semibold mb-2">Posted Internships</h2>
      <div className="grid gap-2 mb-6">
        {internships.map(i => (
          <div key={i.id} className="bg-white p-3 rounded shadow">
            <p className="font-bold">{i.title}</p>
            <p className="text-sm text-slate-500">Branch: {i.branch} · Min CGPA: {i.min_cgpa} · Max Backlogs: {i.max_backlogs}</p>
            <p className="text-sm text-slate-500">{i.city}{i.city && i.state ? ', ' : ''}{i.state}</p>
            <p className="text-sm text-slate-500">
              {i.duration_weeks ? `Duration: ${i.duration_weeks} week${i.duration_weeks > 1 ? 's' : ''}` : ''}
              {i.duration_weeks && i.deadline ? ' · ' : ''}
              {i.deadline ? `Last Date to Apply: ${new Date(i.deadline).toLocaleDateString()}` : ''}
            </p>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-semibold mb-2">Applicants</h2>
      <div className="grid gap-2 mb-6">
        {applicants.map(a => {
          const key = `${a.student_id}_${a.internship_id}`
          const stat = attendanceStats[key]
          const pct = stat && stat.total > 0 ? Math.round((stat.present / stat.total) * 100) : null
          return (
            <div key={a.id} className="bg-white p-3 rounded shadow">
              <div className="flex justify-between items-center">
                <span>
                  {a.students?.branch} · CGPA {a.students?.cgpa} → {a.internships?.title} ({a.status})
                  {a.students?.verified
                    ? <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-1 rounded">✅ College Verified</span>
                    : <span className="ml-2 text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded">⏳ Pending Verification</span>
                  }
                </span>
                {a.status === 'applied' && (
                  <button onClick={() => shortlist(a.id)} className="bg-green-600 text-white px-3 py-1 rounded">Shortlist</button>
                )}
              </div>

              {a.status !== 'applied' && (
                <div className="mt-2 pt-2 border-t flex justify-between items-center flex-wrap gap-2">
                  <span className="text-sm">
                    Attendance: {pct !== null ? `${pct}% (${stat.present}/${stat.total} days)` : 'No records yet'}
                    {stat?.markedToday && <span className="ml-2 text-xs text-slate-500">(Today: {stat.markedToday})</span>}
                  </span>
                  <div className="flex gap-2">
                    {a.status !== 'completed' && (
                      <>
                        <button onClick={() => markAttendance(a.student_id, a.internship_id, 'present')}
                          className="bg-green-100 text-green-700 px-3 py-1 rounded text-sm">Mark Present Today</button>
                        <button onClick={() => markAttendance(a.student_id, a.internship_id, 'absent')}
                          className="bg-red-100 text-red-700 px-3 py-1 rounded text-sm">Mark Absent Today</button>
                      </>
                    )}
                    {a.status === 'shortlisted' && (
                      <button onClick={() => handleGenerateCertificate(a)}
                        className="bg-purple-600 text-white px-3 py-1 rounded text-sm">
                        Mark Completed & Generate Certificate
                      </button>
                    )}
                    {a.status === 'completed' && (
                      <button onClick={() => handleGenerateCertificate(a)}
                        className="bg-purple-100 text-purple-700 px-3 py-1 rounded text-sm">
                        View Certificate
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <h2 className="text-xl font-semibold mb-2">Weekly Progress Reports</h2>
      <div className="grid gap-2">
        {progressReports.length === 0 && (
          <p className="text-sm text-slate-500">No progress reports submitted yet.</p>
        )}
        {progressReports.map(r => (
          <div key={r.id} className="bg-white p-3 rounded shadow">
            <div className="flex justify-between items-start gap-3 flex-wrap">
              <div>
                <p className="text-sm">
                  <span className="font-semibold">{r.students?.branch} student</span> — Week {r.week}
                </p>
                <p className="text-sm text-slate-600 mt-1">{r.content}</p>
                <span className="text-xs capitalize inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {r.status}
                </span>
                {r.mentor_comment && (
                  <p className="text-xs text-slate-500 mt-1">Comment: {r.mentor_comment}</p>
                )}
              </div>
              {r.status === 'pending' && (
                <div className="flex flex-col gap-1 w-full sm:w-64">
                  <input
                    placeholder="Optional comment"
                    value={commentDraft[r.id] || ''}
                    onChange={e => setCommentDraft(prev => ({ ...prev, [r.id]: e.target.value }))}
                    className="border p-1.5 rounded text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => reviewReport(r.id, 'approved', commentDraft[r.id])}
                      className="flex-1 bg-green-600 text-white px-3 py-1 rounded text-sm"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => reviewReport(r.id, 'rejected', commentDraft[r.id])}
                      className="flex-1 bg-red-600 text-white px-3 py-1 rounded text-sm"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {certModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-20">
          <div className="bg-white p-6 rounded-xl w-80 text-center">
            <h3 className="font-bold text-lg mb-2">✅ Certificate Generated</h3>
            <p className="text-sm mb-3">{certModal.app.students?.branch} — {certModal.app.internships?.title}</p>
            <div className="flex justify-center mb-3">
              <QRCodeSVG value={`${window.location.origin}/verify/${certModal.code}`} size={160} />
            </div>
            <p className="text-sm text-slate-500 mb-4">ID: {certModal.code}</p>
            <button onClick={() => setCertModal(null)} className="bg-slate-300 px-4 py-2 rounded w-full">Close</button>
          </div>
        </div>
      )}
    </div>
  )
}