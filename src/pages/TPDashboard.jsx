import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

export default function TPDashboard() {
  const [stats, setStats] = useState({ total: 0, completed: 0, selected: 0, ppo: 0 })
  const [chartData, setChartData] = useState([])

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
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">T&P Command Center</h1>
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded shadow text-center"><p className="text-2xl font-bold">{stats.total}</p><p>Applications</p></div>
        <div className="bg-white p-4 rounded shadow text-center"><p className="text-2xl font-bold">{stats.selected}</p><p>Selected</p></div>
        <div className="bg-white p-4 rounded shadow text-center"><p className="text-2xl font-bold">{stats.completed}</p><p>Completed</p></div>
        <div className="bg-white p-4 rounded shadow text-center"><p className="text-2xl font-bold">{stats.ppo}</p><p>PPO</p></div>
      </div>
      <div className="bg-white p-4 rounded shadow" style={{height: 300}}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <XAxis dataKey="status" /><YAxis /><Tooltip />
            <Bar dataKey="count" fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}