import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import TopBar from '../components/TopBar'

export default function MentorDashboard() {
  const [reports, setReports] = useState([])

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('progress_reports').select('*, students(*)')
    setReports(data || [])
  }

  async function approve(id, comment) {
    await supabase.from('progress_reports').update({ status: 'approved', mentor_comment: comment }).eq('id', id)
    load()
  }

  return (
    <div className="p-8">
      <TopBar title="Mentor Dashboard" />
      <div className="grid gap-2">
        {reports.map(r => (
          <div key={r.id} className="bg-white p-3 rounded shadow">
            <p className="font-bold">Week {r.week} — {r.status}</p>
            <p>{r.content}</p>
            {r.status === 'pending' && (
              <button onClick={() => approve(r.id, 'Good progress')} className="mt-2 bg-green-600 text-white px-3 py-1 rounded">Approve</button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}