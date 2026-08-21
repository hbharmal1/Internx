import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import TopBar from '../components/TopBar'

export default function TPDashboard() {
  const [stats, setStats] = useState({ total: 0, completed: 0, selected: 0, ppo: 0 })
  const [chartData, setChartData] = useState([])
  const [students, setStudents] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ branch: '', cgpa: 0, backlogs: 0 })

  useEffect(() => { load() }, [])

  async function load() {
    const { data: apps } = await supabase.from('applications').select('status')
    const total = apps?.length || 0
    const completed = apps?.filter(a => a.status === 'completed').length || 0
    const selected = apps?.filter(a => a.status === 'selected').length || 0
    const ppo = apps?.filter(a => a.status === 'ppo').length || 0
    setStats({ total, completed, selected, ppo })

    const counts = {}
    apps?.forEach(a => { counts[a.status] = (counts[a.status] || 0) + 1 })
    setChartData(Object.entries(counts).map(([status, count]) => ({ status, count })))

    const { data: s } = await supabase.from('students').select('*, users(*)')
    const { data: allSkills } = await supabase.from('student_skills').select('*')
    const { data: allReports } = await supabase.from('progress_reports').select('*')
    const { data: allAttendance } = await supabase.from('attendance').select('*')

    const enriched = (s || []).map(stu => {
      const skillCount = (allSkills || []).filter(sk => sk.student_id === stu.id).length
      const reports = (allReports || []).filter(r => r.student_id === stu.id)
      const approvedReports = reports.filter(r => r.status === 'approved').length
      const att = (allAttendance || []).filter(a => a.student_id === stu.id)
      const attPct = att.length > 0 ? Math.round((att.filter(a => a.status === 'present').length / att.length) * 100) : null
      return { ...stu, skillCount, reportCount: reports.length, approvedReports, attPct, attTotal: att.length }
    })
    setStudents(enriched)
  }

  function startEdit(s) {
    setEditingId(s.id)
    setEditForm({ branch: s.branch || '', cgpa: s.cgpa || 0, backlogs: s.backlogs || 0 })
  }

  async function saveEdit(id) {
    const { error } = await supabase.from('students').update({
      branch: editForm.branch, cgpa: +editForm.cgpa, backlogs: +editForm.backlogs
    }).eq('id', id)
    if (error) { alert('Error: ' + error.message); return }
    setEditingId(null)
    load()
  }

  async function toggleVerify(s) {
    const { error } = await supabase.from('students').update({ verified: !s.verified }).eq('id', s.id)
    if (error) { alert('Error: ' + error.message); return }
    load()
  }

  return (
    <div className="p-8">
      <TopBar title="T&P Command Center" />

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded shadow text-center"><p className="text-2xl font-bold">{stats.total}</p><p>Applications</p></div>
        <div className="bg-white p-4 rounded shadow text-center"><p className="text-2xl font-bold">{stats.selected}</p><p>Selected</p></div>
        <div className="bg-white p-4 rounded shadow text-center"><p className="text-2xl font-bold">{stats.completed}</p><p>Completed</p></div>
        <div className="bg-white p-4 rounded shadow text-center"><p className="text-2xl font-bold">{stats.ppo}</p><p>PPO</p></div>
      </div>

      <div className="bg-white p-4 rounded shadow mb-6" style={{height: 300}}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <XAxis dataKey="status" /><YAxis /><Tooltip />
            <Bar dataKey="count" fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h2 className="text-xl font-semibold mb-2">Student Reports</h2>
      <div className="grid gap-2">
        {students.map(s => (
          <div key={s.id} className="bg-white p-3 rounded shadow">
            {editingId === s.id ? (
              <div className="grid grid-cols-4 gap-2 items-center">
                <input placeholder="Branch" value={editForm.branch} onChange={e=>setEditForm({...editForm, branch: e.target.value})} className="border p-2 rounded" />
                <input type="number" placeholder="CGPA" value={editForm.cgpa} onChange={e=>setEditForm({...editForm, cgpa: e.target.value})} className="border p-2 rounded" />
                <input type="number" placeholder="Backlogs" value={editForm.backlogs} onChange={e=>setEditForm({...editForm, backlogs: e.target.value})} className="border p-2 rounded" />
                <div className="flex gap-2">
                  <button onClick={() => saveEdit(s.id)} className="bg-blue-600 text-white px-3 py-1 rounded">Save</button>
                  <button onClick={() => setEditingId(null)} className="bg-slate-300 px-3 py-1 rounded">Cancel</button>
                </div>
              </div>
            ) : (
              <div className="flex justify-between items-center">
                <div>
                  <p>
                    <strong>{s.users?.name || 'Unnamed'}</strong> — {s.branch || 'No branch'} · CGPA {s.cgpa} · Backlogs {s.backlogs}
                    {s.verified
                      ? <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-1 rounded">✅ Verified</span>
                      : <span className="ml-2 text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded">⏳ Pending</span>}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    Skills logged: {s.skillCount} · Reports: {s.reportCount} ({s.approvedReports} approved) ·
                    Attendance: {s.attPct !== null ? `${s.attPct}% (${s.attTotal} days)` : 'No records'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => startEdit(s)} className="bg-slate-200 px-3 py-1 rounded">Edit</button>
                  <button onClick={() => toggleVerify(s)} className={`px-3 py-1 rounded text-white ${s.verified ? 'bg-red-500' : 'bg-green-600'}`}>
                    {s.verified ? 'Unverify' : 'Verify'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}