import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { QRCodeSVG } from 'qrcode.react'

export default function Verify() {
  const { code } = useParams()
  const [record, setRecord] = useState(null)

  useEffect(() => { load() }, [code])

  async function load() {
    const { data } = await supabase.from('verifications').select('*, students(*), internships(*)').eq('verification_code', code).single()
    setRecord(data)
  }

  if (!record) return <div className="p-8">Verifying...</div>

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="bg-white p-6 rounded-xl shadow w-80 text-center">
        <h2 className="font-bold text-lg mb-2">✅ Verified by InternX</h2>
        <p>{record.students?.branch} student</p>
        <p>{record.internships?.title}</p>
        <p className="text-sm text-slate-500 mt-2">ID: {record.verification_code}</p>
        <div className="flex justify-center mt-4">
          <QRCodeSVG value={`https://YOUR_DEPLOY_URL/verify/${code}`} />
        </div>
      </div>
    </div>
  )
}