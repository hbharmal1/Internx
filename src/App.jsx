import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import Login from './pages/Login'
import StudentDashboard from './pages/StudentDashboard'
import CompanyDashboard from './pages/CompanyDashboard'
import MentorDashboard from './pages/MentorDashboard'
import TPDashboard from './pages/TPDashboard'
import Verify from './pages/Verify'

const titles = {
  '/': 'InternX — Login',
  '/student': 'InternX — Student Dashboard',
  '/company': 'InternX — Company Dashboard',
  '/mentor': 'InternX — Mentor Dashboard',
  '/tp': 'InternX — T&P Dashboard',
}

function TitleUpdater() {
  const location = useLocation()
  useEffect(() => {
    if (location.pathname.startsWith('/verify')) {
      document.title = 'InternX — Verify'
    } else {
      document.title = titles[location.pathname] || 'InternX'
    }
  }, [location.pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <TitleUpdater />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/student" element={<StudentDashboard />} />
        <Route path="/company" element={<CompanyDashboard />} />
        <Route path="/mentor" element={<MentorDashboard />} />
        <Route path="/tp" element={<TPDashboard />} />
        <Route path="/verify/:code" element={<Verify />} />
      </Routes>
    </BrowserRouter>
  )
}