import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { checkEligibility, skillGap } from '../lib/eligibility'
import { getCertificateForApplication } from '../lib/certificates'
import { QRCodeSVG } from 'qrcode.react'
import TopBar from '../components/TopBar'
import Button from '../components/Button'
import Card from '../components/Card'
import Chip from '../components/Chip'
import EmptyState from '../components/EmptyState'
import { SkeletonList } from '../components/SkeletonLoader'

function Input(props) {
  return (
    <input
      {...props}
      className={`border border-border rounded-xl px-3.5 py-2.5 text-sm bg-white
        placeholder:text-slate-400 focus:border-primary-400 outline-none ${props.className || ''}`}
    />
  )
}

function Select(props) {
  return (
    <select
      {...props}
      className={`border border-border rounded-xl px-3 py-2 text-sm bg-white
        focus:border-primary-400 outline-none ${props.className || ''}`}
    />
  )
}

export default function StudentDashboard() {
  const navigate = useNavigate()
  const [student, setStudent] = useState(null)
  const [internships, setInternships] = useState([])
  const [skills, setSkills] = useState([])
  const [appliedMap, setAppliedMap] = useState({})
  const [notifications, setNotifications] = useState([])
  const [showNotifs, setShowNotifs] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ branch: '', cgpa: 0, backlogs: 0 })
  const [skillForm, setSkillForm] = useState({ name: '', score: 0 })
  const [filterBranch, setFilterBranch] = useState('')
  const [filterSkill, setFilterSkill] = useState('')
  const [filterCity, setFilterCity] = useState('')
  const [reportText, setReportText] = useState('')
  const [reportWeek, setReportWeek] = useState(1)
  const [myReports, setMyReports] = useState([])
  const [viewCert, setViewCert] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { navigate('/'); return }
    const { data: s } = await supabase.from('students').select('*').eq('user_id', user.id).single()
    if (!s) { navigate('/'); return }
    setStudent(s)
    setForm({ branch: s?.branch || '', cgpa: s?.cgpa || 0, backlogs: s?.backlogs || 0 })

    const { data: i } = await supabase.from('internships').select('*')
    setInternships(i || [])

    const { data: sk } = await supabase.from('student_skills').select('*, skills(name)').eq('student_id', s.id)
    setSkills(sk || [])

    const { data: apps } = await supabase.from('applications').select('id, internship_id, status').eq('student_id', s.id)
    const map = {}
    ;(apps || []).forEach(a => { map[a.internship_id] = { id: a.id, status: a.status } })
    setAppliedMap(map)

    const { data: notifs } = await supabase.from('notifications')
      .select('*').eq('student_id', s.id).order('created_at', { ascending: false }).limit(20)
    setNotifications(notifs || [])

    const { data: reports } = await supabase.from('progress_reports')
      .select('*').eq('student_id', s.id).order('week', { ascending: true })
    setMyReports(reports || [])
    setLoading(false)
  }

  async function apply(internshipId) {
    if (appliedMap[internshipId]) return
    const { data, error } = await supabase.from('applications')
      .insert({ student_id: student.id, internship_id: internshipId })
      .select().single()
    if (error) {
      if (error.code === '23505') { load(); return }
      alert('Error: ' + error.message)
      return
    }
    setAppliedMap(prev => ({ ...prev, [internshipId]: { id: data.id, status: 'applied' } }))
  }

  async function withdraw(internshipId) {
    const app = appliedMap[internshipId]
    if (!app) return
    if (!confirm('Withdraw this application?')) return
    const { error } = await supabase.from('applications').delete().eq('id', app.id)
    if (error) { alert('Error: ' + error.message); return }
    setAppliedMap(prev => {
      const next = { ...prev }
      delete next[internshipId]
      return next
    })
  }

  async function markAllRead() {
    if (!student) return
    await supabase.from('notifications').update({ is_read: true }).eq('student_id', student.id).eq('is_read', false)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  async function saveProfile() {
    const { error } = await supabase.from('students').update({
      branch: form.branch,
      cgpa: +form.cgpa,
      backlogs: +form.backlogs,
      status: 'pending'
    }).eq('id', student.id)
    if (error) { alert('Error: ' + error.message); return }
    setEditing(false)
    load()
  }

  async function addSkill() {
    if (!skillForm.name) return
    let { data: existing } = await supabase.from('skills').select('*').eq('name', skillForm.name).single()
    let skillId = existing?.id
    if (!skillId) {
      const { data: created, error } = await supabase.from('skills').insert({ name: skillForm.name }).select().single()
      if (error) { alert('Error: ' + error.message); return }
      skillId = created.id
    }
    const { error } = await supabase.from('student_skills').insert({
      student_id: student.id, skill_id: skillId, score: +skillForm.score
    })
    if (error) { alert('Error: ' + error.message); return }
    setSkillForm({ name: '', score: 0 })
    const { data: sk } = await supabase.from('student_skills').select('*, skills(name)').eq('student_id', student.id)
    setSkills(sk || [])
  }

  async function submitReport() {
    if (!reportText) return
    if (reportWeek < 1) { alert('Week must be 1 or more'); return }
    const { error } = await supabase.from('progress_reports').insert({
      student_id: student.id,
      week: reportWeek,
      content: reportText,
      status: 'pending'
    })
    if (error) { alert('Error: ' + error.message); return }
    setReportText('')
    const { data: reports } = await supabase.from('progress_reports')
      .select('*').eq('student_id', student.id).order('week', { ascending: true })
    setMyReports(reports || [])
  }

  async function handleViewCertificate(internshipId) {
    const cert = await getCertificateForApplication(student.id, internshipId)
    if (cert) setViewCert(cert)
    else alert('Certificate not generated yet by the company.')
  }

  if (!student) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <div className="skeleton h-8 w-64 mb-6" />
        <SkeletonList count={3} />
      </div>
    )
  }

  const branches = [...new Set(internships.map(i => i.branch).filter(Boolean))]
  const cities = [...new Set(internships.map(i => i.city).filter(Boolean))]
  const filteredInternships = internships.filter(i => {
    if (filterBranch && i.branch !== filterBranch) return false
    if (filterCity && i.city !== filterCity) return false
    if (filterSkill && !(i.required_skills || []).some(rs => rs.name.toLowerCase().includes(filterSkill.toLowerCase()))) return false
    return true
  })
  const unreadCount = notifications.filter(n => !n.is_read).length

  const statusChip = {
    verified: <Chip tone="success" icon="✅">Verified by T&P</Chip>,
    rejected: <Chip tone="danger" icon="❌">Rejected — please update your details</Chip>,
    default: <Chip tone="warning" icon="⏳">Pending Verification</Chip>,
  }

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto">
      <TopBar title="Student Dashboard" />

      <div className="flex justify-end mb-4">
        <div className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative w-10 h-10 flex items-center justify-center bg-white rounded-xl border border-border shadow-soft hover:bg-slate-50"
          >
            🔔
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-danger-600 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>
          {showNotifs && (
            <Card padding="p-0" className="absolute right-0 mt-2 w-80 z-10 max-h-96 overflow-y-auto animate-scale-in origin-top-right">
              <div className="flex justify-between items-center p-3 border-b border-border">
                <span className="font-semibold text-sm">Notifications</span>
                <button onClick={markAllRead} className="text-xs text-primary-600 hover:underline">Mark all read</button>
              </div>
              {notifications.length === 0 && (
                <p className="p-4 text-sm text-slate-500 text-center">No notifications yet</p>
              )}
              {notifications.map(n => (
                <div key={n.id} className={`p-3 border-b border-border text-sm last:border-0 ${n.is_read ? 'text-slate-500' : 'font-medium text-slate-800 bg-primary-50/40'}`}>
                  {n.message}
                  <div className="text-xs text-slate-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>

      <Card className="mb-5">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold text-slate-800">My Profile</h2>
          {statusChip[student.status] || statusChip.default}
        </div>

        {editing ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Input placeholder="Branch" value={form.branch} onChange={e=>setForm({...form, branch: e.target.value})} />
            <Input type="number" placeholder="CGPA" value={form.cgpa} onChange={e=>setForm({...form, cgpa: e.target.value})} />
            <Input type="number" placeholder="Backlogs" value={form.backlogs} onChange={e=>setForm({...form, backlogs: e.target.value})} />
            <div className="col-span-1 sm:col-span-3 flex gap-2 mt-2">
              <Button onClick={saveProfile}>Save</Button>
              <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <p className="text-sm text-slate-600">
              CGPA: <span className="font-medium text-slate-800">{student.cgpa}</span> · Branch: <span className="font-medium text-slate-800">{student.branch}</span> · Backlogs: <span className="font-medium text-slate-800">{student.backlogs}</span> · Location: <span className="font-medium text-slate-800">{student.city}{student.city && student.state ? ', ' : ''}{student.state}</span>
            </p>
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>Edit</Button>
          </div>
        )}
      </Card>

      <Card className="mb-5">
        <h2 className="font-semibold text-slate-800 mb-3">My Skills</h2>
        <div className="flex flex-col sm:flex-row gap-2 mb-3">
          <Input placeholder="Skill name (e.g. Python)" value={skillForm.name}
            onChange={e=>setSkillForm({...skillForm, name: e.target.value})}
            className="flex-1" />
          <Input type="number" placeholder="Score (0-100)" value={skillForm.score}
            onChange={e=>setSkillForm({...skillForm, score: e.target.value})}
            className="sm:w-32" />
          <Button onClick={addSkill}>Add</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {skills.length === 0 && <p className="text-sm text-slate-400">No skills added yet.</p>}
          {skills.map(s => (
            <Chip key={s.id} tone="slate">{s.skills?.name}: {s.score}</Chip>
          ))}
        </div>
      </Card>

      <Card className="mb-5">
        <h2 className="font-semibold text-slate-800 mb-3">Weekly Progress Report</h2>
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <Input type="number" min="1" placeholder="Week" value={reportWeek}
            onChange={e => setReportWeek(Math.max(1, +e.target.value))}
            className="sm:w-24" />
          <Input placeholder="What did you work on this week?" value={reportText} onChange={e=>setReportText(e.target.value)} className="flex-1" />
          <Button onClick={submitReport}>Submit</Button>
        </div>
        <div className="grid gap-2">
          {myReports.length === 0 && <p className="text-sm text-slate-400">No reports submitted yet.</p>}
          {myReports.map(r => (
            <div key={r.id} className="text-sm border-l-2 border-primary-200 pl-3 py-0.5">
              <span className="font-medium text-slate-700">Week {r.week}:</span> {r.content} — <span className="capitalize text-primary-600 font-medium">{r.status}</span>
              {r.mentor_comment && <span className="text-slate-500"> ({r.mentor_comment})</span>}
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-3 gap-3">
        <h2 className="text-lg font-bold text-slate-900">Available Internships</h2>
        <div className="flex flex-wrap gap-2">
          <Select value={filterBranch} onChange={e=>setFilterBranch(e.target.value)}>
            <option value="">All Branches</option>
            {branches.map(b => <option key={b} value={b}>{b}</option>)}
          </Select>
          <Select value={filterCity} onChange={e=>setFilterCity(e.target.value)}>
            <option value="">All Cities</option>
            {cities.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Input placeholder="Filter by skill" value={filterSkill} onChange={e=>setFilterSkill(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <SkeletonList count={3} />
      ) : (
        <div className="grid gap-4">
          {filteredInternships.length === 0 && (
            <Card>
              <EmptyState icon="🔍" title="No internships match your filters" description="Try adjusting your branch, city, or skill filters." />
            </Card>
          )}
          {filteredInternships.map(i => {
            const result = checkEligibility(student, i)
            const studentSkillsFormatted = skills.map(s => ({ skill_name: s.skills?.name, score: s.score }))
            const gaps = skillGap(studentSkillsFormatted, i.required_skills)
            const applied = appliedMap[i.id]
            return (
              <Card key={i.id} hover>
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{i.title}</p>
                    <p className="text-sm text-slate-500">{i.city}{i.city && i.state ? ', ' : ''}{i.state}</p>
                    <div className="mt-1.5">
                      {result.eligible ? (
                        <Chip tone="success" icon="🟢">Eligible — {result.reason}</Chip>
                      ) : (
                        <Chip tone="danger" icon="🔴">Not Eligible — {result.reason}</Chip>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {applied ? (
                      applied.status === 'applied' ? (
                        <Button variant="secondary" onClick={() => withdraw(i.id)}>
                          Applied ✅ (Withdraw)
                        </Button>
                      ) : applied.status === 'completed' ? (
                        <Button variant="primary" size="sm" onClick={() => handleViewCertificate(i.id)}>
                          View Certificate
                        </Button>
                      ) : (
                        <Chip tone="primary" className="px-4 py-2 capitalize">{applied.status}</Chip>
                      )
                    ) : (
                      <Button disabled={!result.eligible} onClick={() => apply(i.id)}>
                        Apply
                      </Button>
                    )}
                  </div>
                </div>
                {gaps.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-border">
                    <p className="text-sm font-semibold mb-1.5 text-slate-700">Skill Gap</p>
                    <div className="flex flex-wrap gap-2">
                      {gaps.map(g => (
                        <Chip key={g.skill} tone={g.gap ? 'danger' : 'success'}>
                          {g.skill}: {g.actual}/{g.required} {g.gap ? '⚠️ gap' : '✅'}
                        </Chip>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {viewCert && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-20 animate-fade-in">
          <Card className="w-80 text-center animate-scale-in">
            <h3 className="font-bold text-lg mb-3 text-slate-900">✅ Certificate</h3>
            <div className="flex justify-center mb-3">
              <QRCodeSVG value={`${window.location.origin}/verify/${viewCert.verification_code}`} size={160} />
            </div>
            <p className="text-sm text-slate-500 mb-4">ID: {viewCert.verification_code}</p>
            <Button variant="secondary" className="w-full" onClick={() => setViewCert(null)}>Close</Button>
          </Card>
        </div>
      )}
    </div>
  )
}