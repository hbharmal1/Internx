import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import StudentDashboard from './pages/StudentDashboard'
import CompanyDashboard from './pages/CompanyDashboard'
import MentorDashboard from './pages/MentorDashboard'
import TPDashboard from './pages/TPDashboard'
import Verify from './pages/Verify'

export default function App() {
  return (
    <BrowserRouter>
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