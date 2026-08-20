import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function CompanyDashboard() {
  const [company, setCompany] = useState(null)
  const [internships, setInternships] = useState([])
  const [applicants, setApplicants] = useState([])
  const [form, setForm] = useState({ title: '', min_cgpa: 7, branch: '', max_backlogs: 0 })

  useEffect(() => { load() }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data: c } = await supabase.from('companies').select('*').eq('user_id', user.id).single()
    setCompany(c)
    const { data: i } = await supabase.from('internships').select('*').eq('company_id', c.id)
    setInternships(i || [])
    const { data: apps } = await supabase.from('applications').select('*, students(*), internships(*)')
    setApplicants(apps || [])
  }

  async function postInternship(e) {
    e.preventDefault()
    await supabase.from('internships').insert({ ...form, company_id: company.id })
    setForm({ title: '', min_cgpa: 7, branch: '', max_backlogs: 0 })
    load()
  }

  async function shortlist(appId) {
    await supabase.from('applications').update({ status: 'shortlisted' }).eq('id', appId)
    load()
  }

  if (!company) return <div className="p-8">Loading...</div>

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Company Dashboard — {company.name}</h1>
      <form onSubmit={postInternship} className="bg-white p-4 rounded shadow mb-6 grid grid-cols-2 gap-2">
        <input placeholder="Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} className="border p-2 rounded" />
        <input placeholder="Branch" value={form.branch} onChange={e=>setForm({...form,branch:e.target.value})} className="border p-2 rounded" />
        <input type="number" placeholder="Min CGPA" value={form.min_cgpa} onChange={e=>setForm({...form,min_cgpa:+e.target.value})} className="border p-2 rounded" />
        <input type="number" placeholder="Max Backlogs" value={form.max_backlogs} onChange={e=>setForm({...form,max_backlogs:+e.target.value})} className="border p-2 rounded" />
        <button className="col-span-2 bg-blue-600 text-white py-2 rounded">Post Internship</button>
      </form>

      <h2 className="text-xl font-semibold mb-2">Applicants</h2>
      <div className="grid gap-2">
        {applicants.map(a => (
          <div key={a.id} className="bg-white p-3 rounded shadow flex justify-between">
            <span>{a.students?.branch} · CGPA {a.students?.cgpa} → {a.internships?.title} ({a.status})</span>
            <button onClick={() => shortlist(a.id)} className="bg-green-600 text-white px-3 py-1 rounded">Shortlist</button>
          </div>
        ))}
      </div>
    </div>
  )
}