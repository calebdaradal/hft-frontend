import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { UNAUTH_EVENT } from '@/api/client'
import { useMe } from '@/api/hooks'
import { LiveProvider } from '@/api/live'
import Layout from '@/components/Layout'
import Audit from '@/pages/Audit'
import Dashboard from '@/pages/Dashboard'
import DbMirror from '@/pages/DbMirror'
import Files from '@/pages/Files'
import Jobs from '@/pages/Jobs'
import Login from '@/pages/Login'
import Logs from '@/pages/Logs'
import Paper from '@/pages/Paper'
import Research from '@/pages/Research'

const qc = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } })

function Protected() {
  const me = useMe()
  const nav = useNavigate()
  useEffect(() => {
    const h = () => nav('/login', { replace: true })
    window.addEventListener(UNAUTH_EVENT, h)
    return () => window.removeEventListener(UNAUTH_EVENT, h)
  }, [nav])
  if (me.isLoading) return <div className="p-8 text-muted">Loading…</div>
  if (me.isError || !me.data) return <Navigate to="/login" replace />
  return (
    <LiveProvider>
      <Routes>
        <Route element={<Layout user={me.data.username} />}>
          <Route index element={<Dashboard />} />
          <Route path="paper" element={<Paper />} />
          <Route path="research" element={<Research />} />
          <Route path="logs" element={<Logs />} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="audit" element={<Audit />} />
          <Route path="data" element={<DbMirror />} />
          <Route path="files" element={<Files />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </LiveProvider>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<Protected />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
